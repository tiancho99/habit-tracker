
import {
  Container,
  Heading,
  VStack,
  HStack,
  Box,
  Text,
  Flex,
  SimpleGrid,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { FiTrendingUp, FiCalendar, FiTarget } from "react-icons/fi"

import { GoalsService, DashboardService } from "@/client"
import { ActivityCalendar } from "@/components/Habits/ActivityCalendar"
import GoalsList from "@/components/Habits/GoalsList"
import AddGoal from "@/components/Habits/AddGoal"
import StatisticsCard from "@/components/Habits/StatisticsCard"

export const Route = createFileRoute("/_layout/habits")({
  component: Habits,
})

function Habits() {
  const [viewType, setViewType] = useState<"daily" | "weekly">("daily")
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all")

  const { data: goals, isLoading: goalsLoading } = useQuery({
    queryKey: ["goals", selectedCategoryId],
    queryFn: () => GoalsService.readGoals({
      categoryId: selectedCategoryId === "all" ? undefined : selectedCategoryId,
    }),
  })

  const { data: activityData, isLoading: activityLoading } = useQuery({
    queryKey: ["activity-calendar", viewType],
    queryFn: () => DashboardService.getUserActivityCalendar({
      days: viewType === "daily" ? 30 : 365, // 30 days for daily, 365 days for weekly (to cover full year)
      timezoneOffset: -new Date().getTimezoneOffset(),
      viewType: viewType
    }),
  })

  const { data: statistics, isLoading: statsLoading } = useQuery({
    queryKey: ["user-statistics"],
    queryFn: () => DashboardService.getUserStatistics({ 
      timezoneOffset: -new Date().getTimezoneOffset() 
    }),
  })

  return (
    <Container maxW="full">
      <VStack gap={6} align="stretch">
        {/* Header Section */}
        <Box pt={8}>
          <Flex justify="space-between" align="center" mb={4}>
            <VStack align="start" gap={2}>
              <Heading size="lg">My Habits</Heading>
              <Text color="gray.600">
                Track your daily habits and build lasting routines
              </Text>
            </VStack>
            <AddGoal />
          </Flex>

          {/* Statistics Cards */}
          {!statsLoading && statistics && (
            <SimpleGrid columns={{ base: 2, md: 4 }} gap={4} mb={6}>
              <StatisticsCard
                title="Total Goals"
                value={statistics.total_goals}
                icon={FiTarget}
                color="blue.500"
              />
              <StatisticsCard
                title="Active Goals"
                value={statistics.active_goals}
                icon={FiCalendar}
                color="green.500"
              />
              <StatisticsCard
                title="Current Streak"
                value={`${statistics.current_streak} days`}
                icon={FiTrendingUp}
                color="orange.500"
              />
              <StatisticsCard
                title="Completion Rate"
                value={`${Math.round(statistics.overall_completion_rate)}%`}
                icon={FiTrendingUp}
                color="purple.500"
              />
            </SimpleGrid>
          )}
        </Box>

        {/* Activity Calendar Section */}
        <Box>
          <Flex justify="space-between" align="center" mb={4}>
            <VStack align="start" gap={1}>
              <Heading size="md">Activity Overview</Heading>
              <Text fontSize="sm" color="gray.600">
                {activityData?.total_completions || 0} habit completions in the last year
              </Text>
            </VStack>
            <HStack>
              <select
                size={1}
                value={viewType}
                onChange={(e) => setViewType(e.target.value as "daily" | "weekly")}
                style={{ width: "auto" }}
              >
                <option value="daily">Daily View</option>
                <option value="weekly">Weekly View</option>
              </select>
            </HStack>
          </Flex>

          {!activityLoading && activityData && (
            <ActivityCalendar data={activityData} viewType={viewType} />
          )}
        </Box>


        {/* Goals Section */}
        <Box>
          <Flex justify="space-between" align="center" mb={4}>
            <Heading size="md">Your Goals</Heading>
            <HStack>
              <Text fontSize="sm">Filter by category:</Text>
              <select
                size={1}
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                style={{ width: "auto" }}
              >
                <option value="all">All Categories</option>
                {/* TODO: Add category options dynamically */}
              </select>
            </HStack>
          </Flex>

          {!goalsLoading && goals && (
            <GoalsList goals={goals.data} />
          )}
        </Box>
      </VStack>
    </Container>
  )
}
