
import {
  Box,
  VStack,
  HStack,
  Text,
  SimpleGrid,
  Badge,
} from "@chakra-ui/react"
import { FiTrendingUp, FiTarget } from "react-icons/fi"

import { Avatar } from "@/components/ui/avatar"
import { ActivityCalendar } from "./ActivityCalendar"
import type { UserActivityCalendar } from "@/client/types.gen"

interface MultiUserActivityGridProps {
  users: UserActivityCalendar[]
}

const USER_COLORS = ["green", "blue", "purple", "orange", "pink", "teal", "red", "cyan"]

export default function MultiUserActivityGrid({ users }: MultiUserActivityGridProps) {
  const bgColor = "white"
  const borderColor = "gray.200"

  if (!users || users.length === 0) {
    return (
      <Box
        p={8}
        textAlign="center"
        bg={bgColor}
        borderRadius="md"
        border="1px"
        borderColor={borderColor}
      >
        <Text color="gray.500">No user data available</Text>
      </Box>
    )
  }

  return (
    <VStack gap={6} align="stretch">
      {users.map((userData, index) => {
        const isCurrentUser = index === 0 // First user is always current user
        const userColor = USER_COLORS[index % USER_COLORS.length]

        return (
          <Box
            key={userData.user.id}
            p={5}
            bg={bgColor}
            borderRadius="lg"
            border="2px"
            borderColor={isCurrentUser ? "blue.200" : borderColor}
            position="relative"
          >
            {isCurrentUser && (
              <Badge
                position="absolute"
                top={2}
                right={2}
                colorScheme="blue"
                size="sm"
              >
                You
              </Badge>
            )}

            <VStack gap={4} align="stretch">
              {/* User Header */}
              <HStack gap={4}>
                <Avatar
                  name={userData.user.full_name || userData.user.email}
                  size="md"
                />
                <VStack align="start" gap={0}>
                  <Text fontWeight="semibold" fontSize="lg">
                    {userData.user.full_name || userData.user.email}
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    {userData.user.email}
                  </Text>
                </VStack>
              </HStack>

              {/* User Stats */}
              <SimpleGrid columns={{ base: 3, md: 3 }} gap={4}>
                <VStack align="start" gap={1}>
                  <HStack>
                    <FiTarget size="16px" />
                    <Text fontSize="sm" color="gray.600">
                      Total Completions
                    </Text>
                  </HStack>
                  <Text fontWeight="bold" fontSize="xl" color={`${userColor}.500`}>
                    {userData.total_completions}
                  </Text>
                </VStack>

                <VStack align="start" gap={1}>
                  <HStack>
                    <FiTrendingUp size="16px" />
                    <Text fontSize="sm" color="gray.600">
                      Current Streak
                    </Text>
                  </HStack>
                  <Text fontWeight="bold" fontSize="xl" color={`${userColor}.500`}>
                    {userData.current_streak} days
                  </Text>
                </VStack>

                <VStack align="start" gap={1}>
                  <HStack>
                    <FiTrendingUp size="16px" />
                    <Text fontSize="sm" color="gray.600">
                      Best Streak
                    </Text>
                  </HStack>
                  <Text fontWeight="bold" fontSize="xl" color={`${userColor}.500`}>
                    {userData.longest_streak} days
                  </Text>
                </VStack>
              </SimpleGrid>

              {/* Activity Calendar */}
              <Box>
                <Text fontSize="sm" color="gray.600" mb={2}>
                  Activity in the last year
                </Text>
                <ActivityCalendar 
                  data={userData} 
                  viewType="daily" 
                  userColor={userColor}
                />
              </Box>
            </VStack>
          </Box>
        )
      })}
    </VStack>
  )
}
