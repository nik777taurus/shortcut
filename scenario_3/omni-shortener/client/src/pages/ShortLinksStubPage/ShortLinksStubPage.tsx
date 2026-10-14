import { useNavigate } from 'react-router-dom';
import { Box, Flex, Heading, Text, Button } from '@chakra-ui/react';
import DashboardHeader from '../../components/DashboardHeader/DashboardHeader';
import './ShortLinksStubPage.scss';

export default function ShortLinksStubPage() {
  const navigate = useNavigate();

  return (
    <Box className="short-links-stub">
      <DashboardHeader breadcrumbs={[{ label: 'Короткие ссылки' }]} />

      <Box className="short-links-stub__container">
        <Box className="short-links-stub__header">
          <Heading className="short-links-stub__title">Короткие ссылки</Heading>
          <Text className="short-links-stub__subtitle">
            Управление и мониторинг коротких URL
          </Text>
        </Box>

        <Box className="short-links-stub__card">
          <Box className="short-links-stub__badge">В разработке</Box>

          <Box className="short-links-stub__icon-wrapper">
            <Text className="short-links-stub__icon">🔗</Text>
          </Box>

          <Heading className="short-links-stub__card-title">
            Раздел находится в разработке
          </Heading>

          <Text className="short-links-stub__card-desc">
            Мы обновляем модуль работы с короткими ссылками. Скоро здесь
            появится удобное управление адресами, генератор ссылок, UTM-разметка
            и расширенная статистика переходов.
          </Text>

          <Box className="short-links-stub__features">
            <Flex className="short-links-stub__feature-item">
              <Box className="short-links-stub__feature-icon">⚡</Box>
              <Box className="short-links-stub__feature-info">
                <Text className="short-links-stub__feature-title">
                  Быстрое создание
                </Text>
                <Text className="short-links-stub__feature-desc">
                  Генерация коротких ссылок с собственным алиасом и QR-кодом
                </Text>
              </Box>
            </Flex>

            <Flex className="short-links-stub__feature-item">
              <Box className="short-links-stub__feature-icon">📊</Box>
              <Box className="short-links-stub__feature-info">
                <Text className="short-links-stub__feature-title">
                  Аналитика переходов
                </Text>
                <Text className="short-links-stub__feature-desc">
                  Графики активности, статистика по дням, часам и устройствам
                </Text>
              </Box>
            </Flex>

            <Flex className="short-links-stub__feature-item">
              <Box className="short-links-stub__feature-icon">🎯</Box>
              <Box className="short-links-stub__feature-info">
                <Text className="short-links-stub__feature-title">
                  Кампании и теги
                </Text>
                <Text className="short-links-stub__feature-desc">
                  Группировка ссылок и интеграция с маркетинговыми кампаниями
                </Text>
              </Box>
            </Flex>
          </Box>

          <Flex className="short-links-stub__actions">
            <Button
              id="stub-btn-campaigns"
              className="short-links-stub__btn short-links-stub__btn--primary"
              onClick={() => navigate('/dashboard/campaigns')}
            >
              Перейти к кампаниям
            </Button>
            <Button
              id="stub-btn-overview"
              className="short-links-stub__btn short-links-stub__btn--secondary"
              onClick={() => navigate('/dashboard/overview')}
            >
              Вернуться к обзору
            </Button>
          </Flex>
        </Box>
      </Box>
    </Box>
  );
}
