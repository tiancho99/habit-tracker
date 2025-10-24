
import {
  Button,
  Input,
  Textarea,
  VStack,
  HStack,
  Text,
} from "@chakra-ui/react"
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query"
import { SubmitHandler, useForm } from "react-hook-form"
import { useEffect } from "react"

import {
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
} from "@/components/ui/modal"
import { Field } from "@/components/ui/field"
import { NumberInputRoot, NumberInputField } from "@/components/ui/number-input"
import { Switch } from "@/components/ui/switch"
import { GoalsService, CategoriesService, type GoalPublic } from "@/client"
import useCustomToast from "@/hooks/useCustomToast"

interface GoalFormData {
  title: string
  description: string
  frequency: "daily" | "weekly"
  target_count: number
  category_id?: string
  is_active: boolean
}

interface EditGoalProps {
  goal: GoalPublic
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
}

export default function EditGoal({ goal, isOpen, onOpen, onClose }: EditGoalProps) {
  const showToast = useCustomToast()
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm<GoalFormData>()

  const { data: categories } = useQuery({
    queryKey: ["goal-categories"],
    queryFn: () => CategoriesService.readGoalCategories(),
  })

  const updateGoalMutation = useMutation({
    mutationFn: (data: GoalFormData) =>
      GoalsService.updateGoal({
        id: goal.id,
        requestBody: {
          title: data.title,
          description: data.description || undefined,
          frequency: data.frequency,
          target_count: data.target_count,
          category_id: data.category_id || undefined,
          is_active: data.is_active,
        },
      }),
    onSuccess: () => {
      showToast.showSuccessToast("Goal updated successfully")
      onClose()
      queryClient.invalidateQueries({ queryKey: ["goals"] })
      queryClient.invalidateQueries({ queryKey: ["user-statistics"] })
      queryClient.invalidateQueries({ queryKey: ["activity-calendar"] })
      queryClient.invalidateQueries({ queryKey: ["multi-user-dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
    onError: (error: any) => {
      const errorMessage = error?.body?.detail || "Failed to update goal"
      showToast.showErrorToast(errorMessage)
    },
  })

  useEffect(() => {
    if (goal) {
      reset({
        title: goal.title,
        description: goal.description || "",
        frequency: goal.frequency as "daily" | "weekly",
        target_count: goal.target_count,
        category_id: goal.category_id || "",
        is_active: goal.is_active,
      })
    }
  }, [goal, reset])

  const onSubmit: SubmitHandler<GoalFormData> = (data) => {
    updateGoalMutation.mutate(data)
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  return (
    <Modal open={isOpen} onOpenChange={(e) => e.open ? onOpen() : handleClose()}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Edit Goal</ModalHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ModalBody>
            <VStack gap={4}>
              <Field label="Goal Title" required invalid={!!errors.title}>
                <Input
                  {...register("title", {
                    required: "Goal title is required",
                    minLength: {
                      value: 1,
                      message: "Title must be at least 1 character",
                    },
                  })}
                  placeholder="e.g., Take a 10-minute walk every weekday before working"
                />
              </Field>

              <Field label="Description (Optional)">
                <Textarea
                  {...register("description")}
                  placeholder="Add more details about your goal..."
                  resize="vertical"
                />
              </Field>

              <HStack gap={4} w="full">
                <Field label="Frequency" required>
                  <select {...register("frequency")}>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </Field>

                <Field label="Target Count">
                  <NumberInputRoot
                    min={1}
                    max={10}
                    value={goal?.target_count?.toString() || "1"}
                    onValueChange={(details) => setValue("target_count", details.valueAsNumber || 1)}
                  >
                    <NumberInputField />
                  </NumberInputRoot>
                </Field>
              </HStack>

              <Field label="Category (Optional)">
                <select {...register("category_id")}>
                  <option value="">Select a category</option>
                  {categories?.data?.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field>
                <HStack justify="space-between">
                  <Text fontWeight="medium">Active Goal</Text>
                  <Switch {...register("is_active")} />
                </HStack>
              </Field>
            </VStack>
          </ModalBody>

          <ModalFooter gap={3}>
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
                  <Button
                    type="submit"
                    colorScheme="blue"
                    loading={isSubmitting || updateGoalMutation.isPending}
                    loadingText="Updating..."
                  >
                    Update Goal
                  </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  )
}
