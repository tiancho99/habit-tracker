import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  IconButton,
  Button,
  Spinner,
  Table,
} from "@chakra-ui/react"
import { FiCheck, FiX, FiTrendingUp, FiCalendar } from "react-icons/fi"
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query"
import { Link as RouterLink } from "@tanstack/react-router"

import { GoalsService, CompletionsService, DashboardService } from "@/client"
import useCustomToast from "@/hooks/useCustomToast"

interface ProgressTableProps {
  limit?: number
}

export default function ProgressTable({ limit = 10 }: ProgressTableProps) {
  const showToast = useCustomToast()
  const queryClient = useQueryClient()

  const { data: goals, isLoading: goalsLoading } = useQuery({
    queryKey: ["goals"],
    queryFn: () => GoalsService.readGoals({ limit: limit, isActive: true }),
  })

  const { data: statistics, isLoading: statsLoading } = useQuery({
    queryKey: ["user-statistics"],
    queryFn: () => DashboardService.getUserStatistics({ 
      timezoneOffset: -new Date().getTimezoneOffset() 
    }),
  })

  const toggleCompletionMutation = useMutation({
    mutationFn: (data: { goalId: string; date: string }) =>
      CompletionsService.toggleHabitCompletion({
        goalId: data.goalId,
        date: data.date,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] })
      queryClient.invalidateQueries({ queryKey: ["user-statistics"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["activity-calendar"] })
      queryClient.invalidateQueries({ queryKey: ["multi-user-dashboard"] })
      showToast.showSuccessToast("Habit updated successfully")
    },
    onError: () => {
      showToast.showErrorToast("Failed to update habit")
    },
  })

  const handleToggleCompletion = (goalId: string) => {
    const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD format in local timezone
    toggleCompletionMutation.mutate({ goalId, date: today })
  }

  const getGoalStats = (goalId: string) => {
    return statistics?.goals_stats?.find((stat) => stat.goal.id === goalId)
  }

  const getCompletionStatus = () => {
    // Check if goal was completed today
    // This would need to be implemented with actual completion data
    return {
      completed: false, // Placeholder - would check today's completions
      progress: 0, // Placeholder - would calculate from recent completions
    }
  }

  if (goalsLoading || statsLoading) {
    return (
      <Box
        p={6}
        bg="white"
        borderRadius="md"
        border="1px"
        borderColor="gray.200"
        textAlign="center"
      >
        <Spinner size="md" />
        <Text mt={2} color="gray.500">
          Loading your progress...
        </Text>
      </Box>
    )
  }

  if (!goals?.data || goals.data.length === 0) {
    return (
      <Box
        p={6}
        bg="white"
        borderRadius="md"
        border="1px"
        borderColor="gray.200"
        textAlign="center"
      >
        <Text color="gray.500" mb={4}>
          No active goals yet. Create your first habit to get started!
        </Text>
        <RouterLink to="/habits">
          <Button
            colorScheme="blue"
            size="sm"
          >
            Create Goal
          </Button>
        </RouterLink>
      </Box>
    )
  }

  const displayGoals = goals.data.slice(0, limit)

  return (
    <Box
      bg="white"
      borderRadius="md"
      border="1px"
      borderColor="gray.200"
      overflow="hidden"
    >
      <Table.Root size={{ base: "sm", md: "md" }}>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Goal</Table.ColumnHeader>
            <Table.ColumnHeader>Category</Table.ColumnHeader>
            <Table.ColumnHeader>Frequency</Table.ColumnHeader>
            <Table.ColumnHeader>Progress</Table.ColumnHeader>
            <Table.ColumnHeader>Streak</Table.ColumnHeader>
            <Table.ColumnHeader>This Week</Table.ColumnHeader>
            <Table.ColumnHeader>Actions</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {displayGoals.map((goal) => {
            const stats = getGoalStats(goal.id)
            const status = getCompletionStatus()
            
            return (
              <Table.Row key={goal.id}>
                <Table.Cell>
                  <VStack align="start" gap={1}>
                    <Text fontWeight="medium" fontSize="sm">
                      {goal.title}
                    </Text>
                    {goal.description && (
                      <Text fontSize="xs" color="gray.500">
                        {goal.description}
                      </Text>
                    )}
                  </VStack>
                </Table.Cell>
                
                <Table.Cell>
                  {goal.category ? (
                    <Badge
                      size="sm"
                      colorScheme="blue"
                      variant="subtle"
                    >
                      {goal.category.name}
                    </Badge>
                  ) : (
                    <Text fontSize="xs" color="gray.400">
                      No category
                    </Text>
                  )}
                </Table.Cell>
                
                <Table.Cell>
                  <HStack gap={1}>
                    <FiCalendar size="12px" />
                    <Text fontSize="sm">
                      {goal.frequency === "daily" ? "Daily" : "Weekly"}
                    </Text>
                  </HStack>
                </Table.Cell>
                
                <Table.Cell>
                  <VStack align="start" gap={1} w="full">
                    <HStack gap={2} w="full">
                      <Text fontSize="xs" color="gray.500" minW="fit-content">
                        {stats ? `${Math.round(stats.completion_rate)}%` : "0%"}
                      </Text>
                      <Box
                        w="full"
                        h="8px"
                        bg="gray.200"
                        borderRadius="full"
                        overflow="hidden"
                      >
                        <Box
                          w={`${stats?.completion_rate || 0}%`}
                          h="full"
                          bg="green.500"
                          borderRadius="full"
                        />
                      </Box>
                    </HStack>
                  </VStack>
                </Table.Cell>
                
                <Table.Cell>
                  <HStack gap={1}>
                    <FiTrendingUp size="12px" />
                    <Text fontSize="sm">
                      {stats?.current_streak || 0} days
                    </Text>
                  </HStack>
                </Table.Cell>
                
                <Table.Cell>
                  <Text fontSize="sm">
                    {stats?.this_week_completions || 0} times
                  </Text>
                </Table.Cell>
                
                <Table.Cell>
                  <HStack gap={2}>
                    <IconButton
                      aria-label={status.completed ? "Mark incomplete" : "Mark complete"}
                      size="sm"
                      colorScheme={status.completed ? "red" : "green"}
                      variant={status.completed ? "solid" : "outline"}
                      onClick={() => handleToggleCompletion(goal.id)}
                      loading={toggleCompletionMutation.isPending}
                    >
                      {status.completed ? <FiX /> : <FiCheck />}
                    </IconButton>
                  </HStack>
                </Table.Cell>
              </Table.Row>
            )
          })}
        </Table.Body>
      </Table.Root>

      {/* View all goals link */}
      {goals.data.length > limit && (
        <Box p={4} borderTop="1px" borderColor="gray.200">
          <RouterLink to="/habits">
            <Button
              variant="ghost"
              size="sm"
              w="full"
            >
              View All Goals ({goals.data.length})
            </Button>
          </RouterLink>
        </Box>
      )}

      {goals.data.length <= limit && (
        <Box p={4} borderTop="1px" borderColor="gray.200">
          <RouterLink to="/habits">
            <Button
              variant="ghost"
              size="sm"
              w="full"
            >
              Manage Goals
            </Button>
          </RouterLink>
        </Box>
      )}
    </Box>
  )
}