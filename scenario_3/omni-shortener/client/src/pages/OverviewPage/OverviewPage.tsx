import {
  Box,
  Heading,
  Text,
  VStack,
  HStack,
  CircularProgress,
  CircularProgressLabel,
  Flex,
  Circle,
} from '@chakra-ui/react';
import DashboardHeader from '../../components/DashboardHeader/DashboardHeader';
import { useAuth } from '../../contexts/AuthContext';
import { mockOnboardingSteps } from '../../mocks';
import './OverviewPage.scss';

export default function OverviewPage() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'Пользователь';

  return (
    <Box className="overview-page">
      <DashboardHeader breadcrumbs={[{ label: 'Обзор' }]} />
      <Box className="overview-page__container">
        <Heading className="overview-page__title">
          Добро пожаловать в OMNINOTICE, {firstName}!
        </Heading>

        <Box className="overview-page__card">
          {/* Progress Header */}
          <HStack className="overview-page__progress-header">
            <CircularProgress
              value={25}
              size="64px"
              thickness="8px"
              color="var(--primary)"
              trackColor="var(--slate-200)"
            >
              <CircularProgressLabel
                fontSize="14px"
                fontWeight={700}
                color="var(--primary)"
              >
                25%
              </CircularProgressLabel>
            </CircularProgress>
            <Heading className="overview-page__progress-title">
              Несколько шагов, чтобы начать работу
            </Heading>
          </HStack>

          {/* Steps */}
          <VStack spacing={0} align="stretch">
            {mockOnboardingSteps.map((step, index) => (
              <Flex
                key={step.number}
                className={`overview-page__step ${index > 0 ? 'overview-page__step--divider' : ''}`}
              >
                <Circle
                  className={`overview-page__step-circle ${
                    step.active
                      ? 'overview-page__step-circle--active'
                      : 'overview-page__step-circle--inactive'
                  }`}
                >
                  {step.number}
                </Circle>
                <Box>
                  <Text
                    className={`overview-page__step-title ${
                      step.active
                        ? 'overview-page__step-title--active'
                        : 'overview-page__step-title--inactive'
                    } ${step.description ? 'overview-page__step-title--has-desc' : ''}`}
                  >
                    {step.title}
                  </Text>
                  {step.description && (
                    <Text className="overview-page__step-desc">
                      {step.description}
                    </Text>
                  )}
                </Box>
              </Flex>
            ))}
          </VStack>
        </Box>
      </Box>
    </Box>
  );
}
