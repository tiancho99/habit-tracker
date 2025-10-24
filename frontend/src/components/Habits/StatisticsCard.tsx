
import { Box, VStack, Text, HStack, Icon } from "@chakra-ui/react"
import { useColorModeValue } from "../ui/color-mode"
import { IconType } from "react-icons"

interface StatisticsCardProps {
  title: string
  value: string | number
  icon: IconType
  color: string
  subtitle?: string
}

export default function StatisticsCard({
  title,
  value,
  icon,
  color,
  subtitle,
}: StatisticsCardProps) {
  const bgColor = useColorModeValue("white", "gray.800")
  const borderColor = useColorModeValue("gray.200", "gray.600")

  return (
    <Box
      p={4}
      bg={bgColor}
      borderRadius="md"
      border="1px"
      borderColor={borderColor}
      _hover={{ shadow: "md" }}
      transition="shadow 0.2s"
    >
      <VStack align="start" spacing={2}>
        <HStack>
          <Icon as={icon} color={color} boxSize={5} />
          <Text fontSize="sm" color="gray.600" fontWeight="medium">
            {title}
          </Text>
        </HStack>
        <Text fontSize="2xl" fontWeight="bold" color={color}>
          {value}
        </Text>
        {subtitle && (
          <Text fontSize="xs" color="gray.500">
            {subtitle}
          </Text>
        )}
      </VStack>
    </Box>
  )
}
