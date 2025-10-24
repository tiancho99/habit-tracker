import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  IconButton,
  Button,
  Spinner,
} from "@chakra-ui/react"
import { FiCheck, FiX } from "react-icons/fi"
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query"
import { Link as RouterLink } from "@tanstack/react-router"

import { GoalsService, CompletionsService } from "@/client"
import useCustomToast from "@/hooks/useCustomToast"

interface CompactGoalsListProps {
  limit?: number
}

export default function CompactGoalsList({ limit = 5 }: CompactGoalsListProps) {
  const showToast = useCustomToast()
  const queryClient = useQueryClient()

  const { data: goals, isLoading: goalsLoading } = useQuery({
    queryKey: ["goals"],
    queryFn: () => GoalsService.readGoals({ limit: limit, isActive: true }),
  })

  const toggleCompletionMutation = useMutation({
    mutationFn: (data: { goalId: string; date: string }) =>
      CompletionsService.toggleHabitCompletion({
        goalId: data.goalId,
        date: data.date,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] })
      queryClient.invalidateQueries({ queryKey: ["activity-calendar"] })
      queryClient.invalidateQueries({ queryKey: ["user-statistics"] })
      queryClient.invalidateQueries({ queryKey: ["multi-user-dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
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

  const getCompletionStatus = () => {
    // For now, we'll show a simple status based on the goal being active
    // In a real implementation, you'd check today's completion status
    return {
      completed: false, // This would be determined by checking today's completions
      progress: 0, // This would be calculated based on recent completions
    }
  }

  if (goalsLoading) {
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
          Loading your goals...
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
      p={4}
    >
      <VStack gap={3} align="stretch">
        {displayGoals.map((goal) => {
          const status = getCompletionStatus()
          
          return (
            <Box
              key={goal.id}
              p={3}
              bg="gray.50"
              borderRadius="md"
              border="1px"
              borderColor="gray.200"
            >
              <HStack justify="space-between" align="center">
                <VStack align="start" gap={1} flex={1}>
                  <HStack gap={2}>
                    <Text fontWeight="medium" fontSize="sm">
                      {goal.title}
                    </Text>
                    {goal.category && (
                      <Badge size="sm" colorScheme="blue" variant="subtle">
                        {goal.category.name}
                      </Badge>
                    )}
                  </HStack>
                  {goal.description && (
                    <Text fontSize="xs" color="gray.500">
                      {goal.description}
                    </Text>
                  )}
                  <HStack gap={4} fontSize="xs" color="gray.500">
                    <Text>
                      {goal.frequency === "daily" ? "Daily" : "Weekly"}
                    </Text>
                    <Text>Target: {goal.target_count}</Text>
                  </HStack>
                </VStack>

                <HStack gap={2}>
                  <Box
                    w="60px"
                    h="8px"
                    bg="gray.200"
                    borderRadius="full"
                    overflow="hidden"
                  >
                    <Box
                      w={`${status.progress}%`}
                      h="full"
                      bg="green.500"
                      borderRadius="full"
                    />
                  </Box>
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
              </HStack>
            </Box>
          )
        })}

        {/* View all goals link */}
        {goals.data.length > limit && (
          <Box pt={2} borderTop="1px" borderColor="gray.200">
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
          <Box pt={2} borderTop="1px" borderColor="gray.200">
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
      </VStack>
    </Box>
  )
}