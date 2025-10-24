import {
  Input,
  Textarea,
  VStack,
  HStack,
  useDisclosure,
  Box,
  Text,
} from "@chakra-ui/react"
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query"
import { SubmitHandler, useForm } from "react-hook-form"
import { FiPlus } from "react-icons/fi"

import {
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
} from "@/components/ui/modal"
import { NumberInputRoot, NumberInputField } from "@/components/ui/number-input"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { GoalsService, CategoriesService } from "@/client"
import useCustomToast from "@/hooks/useCustomToast"

interface GoalFormData {
  title: string
  description: string
  frequency: "daily" | "weekly"
  target_count: number
  category_id?: string
  is_active: boolean
}

export default function AddGoal() {
  const { open, onOpen, onClose } = useDisclosure()
  const showToast = useCustomToast()
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<GoalFormData>({
    defaultValues: {
      title: "",
      description: "",
      frequency: "daily",
      target_count: 1,
      is_active: true,
    },
  })

  const { data: categories } = useQuery({
    queryKey: ["goal-categories"],
    queryFn: () => CategoriesService.readGoalCategories(),
  })

  const createGoalMutation = useMutation({
    mutationFn: (data: GoalFormData) =>
      GoalsService.createGoal({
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
      showToast.showSuccessToast("Goal created successfully")
      reset()
      onClose()
      queryClient.invalidateQueries({ queryKey: ["goals"] })
      queryClient.invalidateQueries({ queryKey: ["user-statistics"] })
      queryClient.invalidateQueries({ queryKey: ["activity-calendar"] })
      queryClient.invalidateQueries({ queryKey: ["multi-user-dashboard"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
    onError: (error: any) => {
      const errorMessage = error?.body?.detail || "Failed to create goal"
      showToast.showErrorToast(errorMessage)
    },
  })

  const onSubmit: SubmitHandler<GoalFormData> = (data) => {
    createGoalMutation.mutate(data)
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  return (
    <>
      <Button onClick={onOpen} colorScheme="blue">
        <FiPlus />
        Add Goal
      </Button>

      <Modal open={open} onOpenChange={(e) => e.open ? onOpen() : onClose()}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Create New Goal</ModalHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <ModalBody>
              <VStack gap={4}>
                <Box w="full">
                  <Text mb={2} fontWeight="medium">
                    Goal Title *
                  </Text>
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
                  {errors.title && (
                    <Text color="red.500" fontSize="sm" mt={1}>
                      {errors.title.message}
                    </Text>
                  )}
                </Box>

                <Box w="full">
                  <Text mb={2} fontWeight="medium">
                    Description (Optional)
                  </Text>
                  <Textarea
                    {...register("description")}
                    placeholder="Add more details about your goal..."
                    resize="vertical"
                  />
                </Box>

                <HStack gap={4} w="full">
                  <Box flex={1}>
                    <Text mb={2} fontWeight="medium">
                      Frequency *
                    </Text>
                    <select
                      {...register("frequency")}
                      style={{
                        width: "100%",
                        padding: "8px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "6px",
                        backgroundColor: "white",
                      }}
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </Box>

                  <Box flex={1}>
                    <Text mb={2} fontWeight="medium">
                      Target Count
                    </Text>
                    <NumberInputRoot
                      min={1}
                      max={10}
                      defaultValue="1"
                      onValueChange={(details) => setValue("target_count", details.valueAsNumber || 1)}
                    >
                      <NumberInputField />
                    </NumberInputRoot>
                  </Box>
                </HStack>

                <Box w="full">
                  <Text mb={2} fontWeight="medium">
                    Category (Optional)
                  </Text>
                  <select
                    {...register("category_id")}
                    style={{
                      width: "100%",
                      padding: "8px",
                      border: "1px solid #e2e8f0",
                      borderRadius: "6px",
                      backgroundColor: "white",
                    }}
                  >
                    <option value="">Select a category</option>
                    {categories?.data?.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </Box>

                <Box w="full">
                  <HStack justify="space-between">
                    <Text fontWeight="medium">Active Goal</Text>
                    <Switch
                      {...register("is_active")}
                      defaultChecked
                    />
                  </HStack>
                </Box>
              </VStack>
            </ModalBody>

            <ModalFooter gap={3}>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                colorScheme="blue"
                loading={isSubmitting || createGoalMutation.isPending}
                loadingText="Creating..."
              >
                Create Goal
              </Button>
            </ModalFooter>
          </form>
        </ModalContent>
      </Modal>
    </>
  )
}