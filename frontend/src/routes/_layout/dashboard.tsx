
import {
  Container,
  Heading,
  VStack,
  Box,
  Text,
  Flex,
  SimpleGrid,
  Separator,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { FiUsers, FiTrendingUp, FiTarget, FiCalendar } from "react-icons/fi"

import { DashboardService } from "@/client"
import useAuth from "@/hooks/useAuth"
import { ActivityCalendar } from "@/components/Habits/ActivityCalendar"
import StatisticsCard from "@/components/Habits/StatisticsCard"
import MultiUserActivityGrid from "@/components/Habits/MultiUserActivityGrid"
import CompactGoalsList from "@/components/Habits/CompactGoalsList"
import ProgressTable from "@/components/Habits/ProgressTable"
import AddGoal from "@/components/Habits/AddGoal"

export const Route = createFileRoute("/_layout/dashboard")({
  component: Dashboard,
})

function Dashboard() {
  const { user: currentUser } = useAuth()
  const [viewType, setViewType] = useState<"daily" | "weekly">("daily")

  const { data: multiUserData, isLoading: multiUserLoading } = useQuery({
    queryKey: ["multi-user-dashboard", viewType],
    queryFn: () => DashboardService.getMultiUserDashboard({ 
      days: viewType === "daily" ? 30 : 365, // 30 days for daily, 365 days for weekly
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

  const currentUserData = multiUserData?.users?.[0] // First user is always current user

  return (
    <Container maxW="full">
      <VStack gap={8} align="stretch">
        {/* Header Section */}
        <Box pt={8}>
          <Flex justify="space-between" align="center" mb={6}>
            <VStack align="start" gap={2}>
              <Heading size="lg">
                Hi, {currentUser?.full_name || currentUser?.email} 👋
              </Heading>
              <Text color="gray.600">
                Welcome back! Here's your habit tracking overview
              </Text>
            </VStack>
            <AddGoal />
          </Flex>

          {/* Personal Statistics */}
          {!statsLoading && statistics && (
            <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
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

        <Separator />

        {/* Progress Table */}
        <Box>
          <VStack align="start" gap={4}>
            <Flex justify="space-between" align="center" w="full">
              <VStack align="start" gap={1}>
                <Heading size="md">Your Progress</Heading>
                <Text fontSize="sm" color="gray.600">
                  Track your habits and see your progress at a glance
                </Text>
              </VStack>
              <AddGoal />
            </Flex>
            <ProgressTable limit={5} />
          </VStack>
        </Box>

        <Separator />

        {/* Your Goals */}
        <Box>
          <VStack align="start" gap={4}>
            <VStack align="start" gap={1}>
              <Heading size="md">Quick Goals Overview</Heading>
              <Text fontSize="sm" color="gray.600">
                Quick overview of your active habits
              </Text>
            </VStack>
            <CompactGoalsList limit={3} />
          </VStack>
        </Box>

        <Separator />

        {/* Your Activity */}
        {currentUserData && (
          <Box>
            <VStack align="start" gap={4}>
              <Flex justify="space-between" align="center" w="full">
                <VStack align="start" gap={1}>
                  <Heading size="md">Your Activity</Heading>
                  <Text fontSize="sm" color="gray.600">
                    {currentUserData.total_completions} habit completions in the last year
                  </Text>
                </VStack>
                <select
                  size={1}
                  value={viewType}
                  onChange={(e) => setViewType(e.target.value as "daily" | "weekly")}
                  style={{ width: "auto" }}
                >
                  <option value="daily">Daily View</option>
                  <option value="weekly">Weekly View</option>
                </select>
              </Flex>
              <ActivityCalendar data={currentUserData} viewType={viewType} />
            </VStack>
          </Box>
        )}

        {/* Community Overview */}
        <Box>
          <VStack align="start" gap={4}>
            <VStack align="start" gap={1}>
              <Flex align="center" gap={2}>
                <FiUsers />
                <Heading size="md">Community Activity</Heading>
              </Flex>
              <Text fontSize="sm" color="gray.600">
                See how you compare with other users
              </Text>
            </VStack>

            {!multiUserLoading && multiUserData && (
              <MultiUserActivityGrid users={multiUserData.users} />
            )}
          </VStack>
        </Box>
      </VStack>
    </Container>
  )
}
