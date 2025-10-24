import { Box, Text, Table } from "@chakra-ui/react"
import { useMemo } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { Tooltip } from "@/components/ui/tooltip"
import { CompletionsService } from "@/client"
import type { UserActivityCalendar } from "@/client/types.gen"

interface ActivityCalendarProps {
  data: UserActivityCalendar
  viewType: "daily" | "weekly"
  userColor?: string
}

export function ActivityCalendar({ data, viewType, userColor = "green" }: ActivityCalendarProps) {
  const queryClient = useQueryClient()

  // Mutation for toggling habit completion
  const toggleCompletionMutation = useMutation({
    mutationFn: ({ goalId, date }: { goalId: string; date: string }) =>
      CompletionsService.toggleHabitCompletion({
        goalId,
        date,
      }),
    onSuccess: (data) => {
      console.log('Toggle success:', data)
      // Invalidate and refetch all related data
      queryClient.invalidateQueries({ queryKey: ["activity-calendar"] })
      queryClient.invalidateQueries({ queryKey: ["multi-user-dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["user-statistics"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
    onError: (error) => {
      console.error('Toggle error:', error)
    },
  })

  const handleCellClick = (goalId: string, date: string, currentCompleted: boolean) => {
    console.log('Cell clicked:', { goalId, date, currentCompleted })
    
    // Convert the date to local timezone format to match other components
    const localDate = new Date(date + 'T00:00:00').toLocaleDateString('en-CA')
    console.log('Original date:', date)
    console.log('Local date:', localDate)
    console.log('Sending date to backend:', localDate)
    
    // Let backend handle the toggle logic
    toggleCompletionMutation.mutate({
      goalId,
      date: localDate,
    })
  }

  // Generate solid color based on completion
  const getCompletionColor = (completed: boolean) => {
    if (!completed) return "gray.300"
    const colors = {
      green: "green.500",
      blue: "blue.500",
      purple: "purple.500",
      orange: "orange.500",
    }
    return colors[userColor as keyof typeof colors] || colors.green
  }

  // Generate intensity-based color for weekly view (-1.0 to 1.0)
  const getIntensityColor = (intensity: number) => {
    // Handle the new -1 to 1 range where 0 = target achieved
    if (intensity === 0) return "green.500" // At target - medium green
    
    if (intensity < 0) {
      // Below target: use lighter colors (-1 to 0)
      const greenIntensity = Math.abs(intensity) // Convert to positive for color mapping
      const greenColors = [
        "green.100", // Very light green (-1)
        "green.200", // Light green
        "green.300", // Light-medium green
        "green.400", // Medium-light green
        "green.500", // Medium green (0)
      ]
      const colorIndex = Math.min(Math.floor(greenIntensity * 4), 4)
      return greenColors[colorIndex]
    } else {
      // Above target: use darker colors (0 to 1)
      const greenColors = [
        "green.500", // Medium green (0)
        "green.600", // Medium-dark green
        "green.700", // Dark green
        "green.800", // Very dark green
        "green.900", // Darkest green (+1)
      ]
      const colorIndex = Math.min(Math.floor(intensity * 4), 4)
      return greenColors[colorIndex]
    }
  }

  // Process goal data and create a clean structure
  const processedData = useMemo(() => {
    if (!data?.goal_rows || data.goal_rows.length === 0) {
      return { dates: [], goalDataMap: new Map() }
    }

    if (viewType === "daily") {
      // Daily view: Get all unique dates from all goals - trust backend to send correct range
      const allDates = new Set<string>()
      data.goal_rows.forEach(goalRow => {
        goalRow.daily_completions.forEach(day => {
          allDates.add(day.date)
        })
      })

      // Sort dates - backend should already send the correct range
      const sortedDates = Array.from(allDates)
        .sort((a, b) => a.localeCompare(b))

      // Create a map for each goal's data
      const goalDataMap = new Map()
      data.goal_rows.forEach(goalRow => {
        const dayMap = new Map()
        goalRow.daily_completions.forEach(day => {
          dayMap.set(day.date, day)
        })
        goalDataMap.set(goalRow.goal.id, {
          goal: goalRow.goal,
          dayMap
        })
      })

      return {
        dates: sortedDates,
        goalDataMap
      }
    } else {
      // Weekly view: Get all unique week start dates from all goals
      const allWeekDates = new Set<string>()
      data.goal_rows.forEach(goalRow => {
        if (goalRow.weekly_completions) {
          goalRow.weekly_completions.forEach(week => {
            allWeekDates.add(week.week_start_date)
          })
        }
      })

      // Sort week dates
      const sortedWeekDates = Array.from(allWeekDates)
        .sort((a, b) => a.localeCompare(b))

      // Create a map for each goal's weekly data
      const goalDataMap = new Map()
      data.goal_rows.forEach(goalRow => {
        const weekMap = new Map()
        if (goalRow.weekly_completions) {
          goalRow.weekly_completions.forEach(week => {
            weekMap.set(week.week_start_date, week)
          })
        }
        goalDataMap.set(goalRow.goal.id, {
          goal: goalRow.goal,
          weekMap
        })
      })

      return {
        dates: sortedWeekDates,
        goalDataMap
      }
    }
  }, [data, viewType])

  // Generate month labels for the date range
  const monthLabels = useMemo(() => {
    if (processedData.dates.length === 0) return []
    
    const labels: { date: string; label: string; span: number }[] = []
    let currentMonth = ''
    let spanCount = 0
    
    processedData.dates.forEach((date: string, index: number) => {
      if (viewType === "daily") {
        // Daily view: group by month
        const [year, month] = date.split('-')
        const monthKey = `${year}-${month}`
        
        // Check if this is the start of a new week (Monday) - add separator column
        const [yearNum, monthNum, dayNum] = date.split('-').map(Number)
        const dateObj = new Date(yearNum, monthNum - 1, dayNum)
        const dayOfWeek = dateObj.getDay()
        const isStartOfWeek = dayOfWeek === 1
        
        if (monthKey !== currentMonth) {
          // Save previous month if exists
          if (currentMonth) {
            labels[labels.length - 1].span = spanCount
          }
          
          // Start new month
          const monthName = new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-US', { month: 'short' })
          labels.push({
            date,
            label: monthName,
            span: 1
          })
          currentMonth = monthKey
          spanCount = 1
          
          // Add separator column if this is start of week and not first date
          if (isStartOfWeek && index > 0) {
            spanCount += 1 // Add 1 for the separator column
          }
        } else {
          spanCount++
          
          // Add separator column if this is start of week and not first date
          if (isStartOfWeek && index > 0) {
            spanCount += 1 // Add 1 for the separator column
          }
          
          labels[labels.length - 1].span = spanCount
        }
      } else {
        // Weekly view: group by month based on week start date
        const [year, month] = date.split('-')
        const monthKey = `${year}-${month}`
        
        if (monthKey !== currentMonth) {
          // Save previous month if exists
          if (currentMonth) {
            labels[labels.length - 1].span = spanCount
          }
          
          // Start new month
          const monthName = new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-US', { month: 'short' })
          labels.push({
            date,
            label: monthName,
            span: 1
          })
          currentMonth = monthKey
          spanCount = 1
        } else {
          spanCount++
          labels[labels.length - 1].span = spanCount
        }
      }
    })
    
    // Update the last month's span
    if (labels.length > 0) {
      labels[labels.length - 1].span = spanCount
    }
    
    return labels
  }, [processedData.dates, viewType])

  if (processedData.dates.length === 0) {
    return (
      <Box w="full" textAlign="center" py={8}>
        <Text fontSize="sm" color="gray.500">
          No goals available. Create your first goal to see your activity calendar.
        </Text>
      </Box>
    )
  }

  return (
    <>
      <Box
        w="full"
        overflowX="auto"
        borderTop="1px solid"
        borderBottom="1px solid"
        borderColor="gray.200"
      >
        <Table.Root 
          size="sm" 
          variant="outline" 
          style={{ 
            tableLayout: "fixed", 
            borderSpacing: "1px",
            minWidth: viewType === "daily" ? "1000px" : "1200px",
            width: "max-content"
          }}
        >
        <Table.Header>
          {/* Month labels row */}
          <Table.Row h={{ base: "40px", md: "50px" }} bg="gray.50">
            <Table.ColumnHeader 
              w={{ base: "80px", md: "100px" }} 
              textAlign="left" 
              fontSize={{ base: "xs", md: "sm" }} 
              color="gray.600" 
              fontWeight="semibold"
              bg="gray.50"
              borderBottom="1px solid"
              borderColor="gray.200"
              position="sticky"
              left={0}
              zIndex={10}
              boxShadow="2px 0 4px rgba(0,0,0,0.1)"
            >
              Goals
            </Table.ColumnHeader>
            {monthLabels.map((monthLabel, index) => (
              <Table.ColumnHeader 
                key={index}
                textAlign="center" 
                fontSize={{ base: "xs", md: "sm" }} 
                color="gray.600" 
                fontWeight="semibold" 
                p={0}
                colSpan={monthLabel.span}
                bg="gray.50"
                borderBottom="1px solid"
                borderColor="gray.200"
              >
                <Text
                  transform="rotate(-90deg)"
                  whiteSpace="nowrap"
                  fontSize={{ base: "xs", md: "sm" }}
                  color="gray.600"
                  fontWeight="semibold"
                >
                  {monthLabel.label}
                </Text>
              </Table.ColumnHeader>
            ))}
          </Table.Row>
          
          {/* Day headers row */}
          <Table.Row bg="gray.50">
            <Table.ColumnHeader 
              w={{ base: "80px", md: "100px" }} 
              textAlign="left" 
              fontSize={{ base: "xs", md: "sm" }} 
              color="gray.600" 
              fontWeight="semibold"
              bg="gray.50"
              borderBottom="1px solid"
              borderColor="gray.200"
              position="sticky"
              left={0}
              zIndex={10}
              boxShadow="2px 0 4px rgba(0,0,0,0.1)"
            >
              Goals
            </Table.ColumnHeader>
            {processedData.dates.map((date: string, index: number) => {
              if (viewType === "daily") {
                // Daily view: show day initials with week separators
                const [year, month, day] = date.split('-').map(Number)
                const dateObj = new Date(year, month - 1, day) // month is 0-indexed
                const dayOfWeek = dateObj.getDay()
                const dayInitials = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
                
                // Check if this is the start of a new week (Monday)
                const isStartOfWeek = dayOfWeek === 1
                
                return (
                  <>
                    {/* Week separator */}
                    {isStartOfWeek && index > 0 && (
                      <Table.ColumnHeader 
                        key={`separator-${index}`}
                        w="2px" 
                        p={0}
                        bg="gray.300"
                        borderBottom="1px solid"
                        borderColor="gray.200"
                      />
                    )}
                    
                    {/* Day header */}
                    <Table.ColumnHeader 
                      key={index}
                      w={{ base: "18px", md: "22px" }} 
                      textAlign="center" 
                      fontSize={{ base: "xs", md: "sm" }} 
                      color="gray.500" 
                      fontWeight="medium" 
                      p={1}
                      verticalAlign="middle"
                      bg="gray.50"
                      borderBottom="1px solid"
                      borderColor="gray.200"
                    >
                      {dayInitials[dayOfWeek]}
                    </Table.ColumnHeader>
                  </>
                )
              } else {
                // Weekly view: show week start date (first day of the week)
                const [year, month, day] = date.split('-').map(Number)
                const dateObj = new Date(year, month - 1, day)
                const dayOfMonth = dateObj.getDate()
                
                return (
                  <Table.ColumnHeader 
                    key={index}
                    w={{ base: "14px", md: "16px" }} 
                    textAlign="center" 
                    fontSize={{ base: "xs", md: "sm" }} 
                    color="gray.500" 
                    fontWeight="medium" 
                    p={1}
                    verticalAlign="middle"
                    bg="gray.50"
                    borderBottom="1px solid"
                    borderColor="gray.200"
                  >
                    {dayOfMonth}
                  </Table.ColumnHeader>
                )
              }
            })}
          </Table.Row>
        </Table.Header>
        
        <Table.Body>
          {Array.from(processedData.goalDataMap.values()).map((goalData: any, goalIndex: number) => (
            <Table.Row key={goalIndex} _hover={{ bg: "gray.25" }}>
              {/* Goal label */}
              <Table.Cell 
                w={{ base: "80px", md: "100px" }} 
                fontSize={{ base: "xs", md: "sm" }} 
                color="gray.700" 
                fontWeight="medium" 
                p={2}
                bg="white"
                borderRight="1px solid"
                borderColor="gray.200"
                textAlign="left"
                position="sticky"
                left={0}
                zIndex={5}
                boxShadow="2px 0 4px rgba(0,0,0,0.1)"
              >
                {goalData.goal.title}
              </Table.Cell>
              
              {/* All days/weeks for this goal */}
              {processedData.dates.map((date: string, dayIndex: number) => {
                if (viewType === "daily") {
                  // Daily view: use dayMap with week separators
                  const dayData = goalData.dayMap.get(date)
                  const [year, month, day] = date.split('-').map(Number)
                  const dateObj = new Date(year, month - 1, day)
                  const dayOfWeek = dateObj.getDay()
                  const isStartOfWeek = dayOfWeek === 1
                  
                  return (
                    <>
                      {/* Week separator */}
                      {isStartOfWeek && dayIndex > 0 && (
                        <Table.Cell 
                          key={`separator-${goalIndex}-${dayIndex}`}
                          w="2px" 
                          p={0}
                          bg="gray.300"
                        />
                      )}
                      
                      {/* Day cell */}
                      <Table.Cell 
                        key={`${goalIndex}-${dayIndex}`} 
                        w={{ base: "18px", md: "22px" }} 
                        p={1} 
                        textAlign="center" 
                        verticalAlign="middle"
                        bg="white"
                      >
                        <Tooltip
                          content={
                            dayData
                              ? (() => {
                                  // Parse date string correctly to avoid timezone issues
                                  const [year, month, day] = dayData.date.split('-').map(Number)
                                  const date = new Date(year, month - 1, day)
                                  return `${goalData.goal.title}: ${dayData.count} completions on ${date.toLocaleDateString()}`
                                })()
                              : `${goalData.goal.title}: No data for this day`
                          }
                        >
                        <Box
                          w={{ base: "16px", md: "18px" }}
                          h={{ base: "16px", md: "18px" }}
                          bg={
                            dayData 
                              ? getCompletionColor(dayData.count > 0)
                              : "gray.200"
                          }
                          borderRadius="3px"
                          cursor="pointer"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          border="1px solid"
                          borderColor={
                            dayData 
                              ? getCompletionColor(dayData.count > 0)
                              : "gray.300"
                          }
                          _hover={{
                            transform: "scale(1.15)",
                            transition: "all 0.15s ease",
                            shadow: "sm",
                            borderColor: "gray.400"
                          }}
                          onClick={() => handleCellClick(
                            goalData.goal.id,
                            dayData?.date || date,
                            (dayData?.count || 0) > 0
                          )}
                        />
                        </Tooltip>
                      </Table.Cell>
                    </>
                  )
                } else {
                  // Weekly view: use weekMap
                  const weekData = goalData.weekMap.get(date)
                  
                  return (
                    <Table.Cell 
                      key={`${goalIndex}-${dayIndex}`} 
                      w={{ base: "14px", md: "16px" }} 
                      p={1} 
                      textAlign="center" 
                      verticalAlign="middle"
                      bg="white"
                    >
                      <Tooltip
                        content={
                          weekData
                            ? (() => {
                                // Parse date string correctly to avoid timezone issues
                                const [year, month, day] = weekData.week_start_date.split('-').map(Number)
                                const weekStartDate = new Date(year, month - 1, day)
                                return `${goalData.goal.title}: ${weekData.completed_days}/${weekData.weekly_target} completed in week starting ${weekStartDate.toLocaleDateString()}`
                              })()
                            : `${goalData.goal.title}: No data for this week`
                        }
                      >
                        <Box
                          w={{ base: "12px", md: "14px" }}
                          h={{ base: "12px", md: "14px" }}
                          bg={
                            weekData 
                              ? (weekData.completed_days === 0 
                                  ? "gray.200" 
                                  : getIntensityColor(weekData.intensity))
                              : "gray.200"
                          }
                          borderRadius="3px"
                          cursor="pointer"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          border="1px solid"
                          borderColor={
                            weekData 
                              ? (weekData.completed_days === 0 
                                  ? "gray.300" 
                                  : getIntensityColor(weekData.intensity))
                              : "gray.300"
                          }
                          _hover={{
                            transform: "scale(1.15)",
                            transition: "all 0.15s ease",
                            shadow: "sm",
                            borderColor: "gray.400"
                          }}
                          onClick={() => handleCellClick(
                            goalData.goal.id,
                            weekData?.week_start_date || date,
                            (weekData?.intensity || 0) > 0
                          )}
                        />
                      </Tooltip>
                    </Table.Cell>
                  )
                }
              })}
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      </Box>
      
       {/* Intensity Legend for Weekly View */}
       {viewType === "weekly" && (
         <Box mt={4} display="flex" alignItems="center" justifyContent="center" gap={3} p={3} bg="gray.50" borderRadius="md">
           <Text fontSize="sm" color="gray.600" fontWeight="medium">No Activity</Text>
           <Box display="flex" gap={1}>
             <Box
               w="14px"
               h="14px"
               bg="gray.200"
               borderRadius="3px"
               border="1px solid"
               borderColor="gray.300"
             />
           </Box>
           <Text fontSize="sm" color="gray.600" fontWeight="medium">Below Target</Text>
           <Box display="flex" gap={1}>
             {[-0.8, -0.4, 0].map((intensity, index) => (
               <Box
                 key={index}
                 w="14px"
                 h="14px"
                 bg={getIntensityColor(intensity)}
                 borderRadius="3px"
                 border="1px solid"
                 borderColor={getIntensityColor(intensity)}
               />
             ))}
           </Box>
           <Text fontSize="sm" color="gray.600" fontWeight="medium">Above Target</Text>
           <Box display="flex" gap={1}>
             {[0.4, 0.8].map((intensity, index) => (
               <Box
                 key={index + 3}
                 w="14px"
                 h="14px"
                 bg={getIntensityColor(intensity)}
                 borderRadius="3px"
                 border="1px solid"
                 borderColor={getIntensityColor(intensity)}
               />
             ))}
           </Box>
         </Box>
       )}
    </>
  )
}