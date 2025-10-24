
import { Button, Text, VStack } from "@chakra-ui/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import {
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
} from "@/components/ui/modal"
import { GoalsService, type GoalPublic } from "@/client"
import useCustomToast from "@/hooks/useCustomToast"

interface DeleteGoalProps {
  goal: GoalPublic
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
}

export default function DeleteGoal({ goal, isOpen, onOpen, onClose }: DeleteGoalProps) {
  const showToast = useCustomToast()
  const queryClient = useQueryClient()

  const deleteGoalMutation = useMutation({
    mutationFn: () => GoalsService.deleteGoal({ id: goal.id }),
    onSuccess: () => {
      showToast.showSuccessToast("Goal deleted successfully")
      onClose()
      queryClient.invalidateQueries({ queryKey: ["goals"] })
      queryClient.invalidateQueries({ queryKey: ["user-statistics"] })
      queryClient.invalidateQueries({ queryKey: ["activity-calendar"] })
      queryClient.invalidateQueries({ queryKey: ["multi-user-dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
    onError: (error: any) => {
      const errorMessage = error?.body?.detail || "Failed to delete goal"
      showToast.showErrorToast(errorMessage)
    },
  })

  const handleDelete = () => {
    deleteGoalMutation.mutate()
  }

  return (
    <Modal open={isOpen} onOpenChange={(e) => e.open ? onOpen() : onClose()}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Delete Goal</ModalHeader>
        <ModalBody>
          <VStack gap={4}>
            <Text>
              Are you sure you want to delete the goal <strong>"{goal.title}"</strong>?
            </Text>
            <Text fontSize="sm" color="gray.600">
              This action cannot be undone. All habit completion data for this goal will also be deleted.
            </Text>
          </VStack>
        </ModalBody>
        <ModalFooter gap={3}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
            <Button
              colorScheme="red"
              onClick={handleDelete}
              loading={deleteGoalMutation.isPending}
              loadingText="Deleting..."
            >
              Delete Goal
            </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
