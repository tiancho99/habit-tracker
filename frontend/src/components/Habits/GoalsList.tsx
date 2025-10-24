
import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  IconButton,
  SimpleGrid,
  Flex,
} from "@chakra-ui/react"
import { FiEdit, FiTrash2, FiCheck, FiTrendingUp } from "react-icons/fi"
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query"
import { useState } from "react"

import { Tooltip } from "@/components/ui/tooltip"
import { ProgressRoot, ProgressBar } from "@/components/ui/progress"
import { CompletionsService, DashboardService, type GoalPublic } from "@/client"
import useCustomToast from "@/hooks/useCustomToast"
import EditGoal from "./EditGoal"
import DeleteGoal from "./DeleteGoal"

interface GoalsListProps {
  goals: GoalPublic[]
}

export default function GoalsList({ goals }: GoalsListProps) {
  const bgColor = "white"
  const borderColor = "gray.200"
  const showToast = useCustomToast()
  const queryClient = useQueryClient()
  const [editingGoal, setEditingGoal] = useState<GoalPublic | null>(null)
  const [deletingGoal, setDeletingGoal] = useState<GoalPublic | null>(null)

  const toggleCompletionMutation = useMutation({
    mutationFn: (data: { goalId: string; date: string }) =>
      CompletionsService.toggleHabitCompletion({
        goalId: data.goalId,
        date: data.date,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] })
      queryClient.invalidateQueries({ queryKey: ["activity-calendar"] })
      queryClient.invalidateQueries({ queryKey: ["multi-user-dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["user-statistics"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
      showToast.showSuccessToast("Habit updated successfully")
    },
    onError: () => {
      showToast.showErrorToast("Failed to update habit")
    },
  })

  const { data: goalStats } = useQuery({
    queryKey: ["user-statistics"],
    queryFn: () => DashboardService.getUserStatistics({ 
      timezoneOffset: -new Date().getTimezoneOffset() 
    }),
  })

  const handleToggleCompletion = (goalId: string) => {
    const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD format in local timezone
    toggleCompletionMutation.mutate({ goalId, date: today })
  }

  const getGoalStats = (goalId: string) => {
    return goalStats?.goals_stats?.find((stat) => stat.goal.id === goalId)
  }

  if (goals.length === 0) {
    return (
      <Box
        p={8}
        textAlign="center"
        bg={bgColor}
        borderRadius="md"
        border="1px"
        borderColor={borderColor}
      >
        <Text color="gray.500" mb={4}>
          No goals yet. Create your first habit to get started!
        </Text>
      </Box>
    )
  }

  return (
    <VStack gap={4} align="stretch">
      {goals.map((goal) => {
        const stats = getGoalStats(goal.id)
        
        return (
          <Box
            key={goal.id}
            p={4}
            bg={bgColor}
            borderRadius="md"
            border="1px"
            borderColor={borderColor}
            _hover={{ shadow: "md" }}
            transition="shadow 0.2s"
          >
            <Flex justify="space-between" align="start">
              <VStack align="start" gap={3} flex={1}>
                <HStack gap={3} w="full">
                  <VStack align="start" gap={1} flex={1}>
                    <HStack>
                      <Text fontWeight="semibold" fontSize="lg">
                        {goal.title}
                      </Text>
                      <Badge
                        colorScheme={goal.frequency === "daily" ? "blue" : "purple"}
                        size="sm"
                      >
                        {goal.frequency}
                      </Badge>
                      {!goal.is_active && (
                        <Badge colorScheme="gray" size="sm">
                          Inactive
                        </Badge>
                      )}
                      {goal.category && (
                        <Badge
                          bg={goal.category.color}
                          color="white"
                          size="sm"
                        >
                          {goal.category.name}
                        </Badge>
                      )}
                    </HStack>
                    
                    {goal.description && (
                      <Text fontSize="sm" color="gray.600">
                        {goal.description}
                      </Text>
                    )}
                  </VStack>

                  <HStack>
                    <Tooltip content={`Mark as completed for today`}>
                      <IconButton
                        aria-label="Toggle completion"
                        size="sm"
                        colorScheme="green"
                        variant="outline"
                        onClick={() => handleToggleCompletion(goal.id)}
                        loading={toggleCompletionMutation.isPending}
                      >
                        <FiCheck />
                      </IconButton>
                    </Tooltip>
                    <IconButton
                      aria-label="Edit goal"
                      size="sm"
                      onClick={() => setEditingGoal(goal)}
                    >
                      <FiEdit />
                    </IconButton>
                    <IconButton
                      aria-label="Delete goal"
                      size="sm"
                      variant="outline"
                      colorScheme="red"
                      onClick={() => setDeletingGoal(goal)}
                    >
                      <FiTrash2 />
                    </IconButton>
                  </HStack>
                </HStack>

                {stats && (
                  <SimpleGrid columns={{ base: 2, md: 4 }} gap={4} w="full">
                    <VStack align="start" gap={1}>
                      <Text fontSize="xs" color="gray.500">
                        Completion Rate
                      </Text>
                      <HStack gap={2}>
                        <Text fontWeight="semibold">
                          {Math.round(stats.completion_rate)}%
                        </Text>
                        <ProgressRoot
                          value={stats.completion_rate}
                          size="sm"
                          colorScheme="green"
                          w="60px"
                        >
                          <ProgressBar />
                        </ProgressRoot>
                      </HStack>
                    </VStack>

                    <VStack align="start" gap={1}>
                      <Text fontSize="xs" color="gray.500">
                        Current Streak
                      </Text>
                      <HStack>
                        <FiTrendingUp size="12px" />
                        <Text fontWeight="semibold">
                          {stats.current_streak} days
                        </Text>
                      </HStack>
                    </VStack>

                    <VStack align="start" gap={1}>
                      <Text fontSize="xs" color="gray.500">
                        This Week
                      </Text>
                      <Text fontWeight="semibold">
                        {stats.this_week_completions} times
                      </Text>
                    </VStack>

                    <VStack align="start" gap={1}>
                      <Text fontSize="xs" color="gray.500">
                        This Month
                      </Text>
                      <Text fontWeight="semibold">
                        {stats.this_month_completions} times
                      </Text>
                    </VStack>
                  </SimpleGrid>
                )}
              </VStack>
            </Flex>
          </Box>
        )
      })}

      {editingGoal && (
        <EditGoal
          goal={editingGoal}
          isOpen={!!editingGoal}
          onOpen={() => {}}
          onClose={() => setEditingGoal(null)}
        />
      )}

      {deletingGoal && (
        <DeleteGoal
          goal={deletingGoal}
          isOpen={!!deletingGoal}
          onOpen={() => {}}
          onClose={() => setDeletingGoal(null)}
        />
      )}
    </VStack>
  )
}
