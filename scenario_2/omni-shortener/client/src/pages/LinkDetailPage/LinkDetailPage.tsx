import { useState } from 'react';
import { useSearchParams, useParams } from 'react-router-dom';
import {
  Box,
  Heading,
  Text,
  Flex,
  Badge,
  HStack,
  Button,
  Tag,
  IconButton,
  Select,
} from '@chakra-ui/react';
import { CopyIcon } from '@chakra-ui/icons';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
  LabelList,
} from 'recharts';
import DashboardHeader from '../../components/DashboardHeader/DashboardHeader';
import ProgressModal from '../../components/ProgressModal/ProgressModal';
import {
  mockLinkDetail,
  mockDailyData,
  mockHourlyData,
  mockStatCards,
} from '@/mocks';
import { exportStatsCsv } from '@/utils/exportStatsCsv.ts';
import './LinkDetailPage.scss';

type CardState = 'data' | 'error' | 'waiting';

const STATS_PERIOD = '07.09.2026 — 13.09.2026';

export default function LinkDetailPage() {
  const { id: _id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const cardState = (searchParams.get('state') as CardState) || 'data';
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const setCardState = (state: CardState) => {
    setSearchParams({ state });
  };

  return (
    <Box className="link-detail-page">
      <DashboardHeader
        breadcrumbs={[
          { label: 'Короткие ссылки', path: '/dashboard/links' },
          { label: 'Карточка ссылки' },
        ]}
      />
      <Box px="32px" py="28px">
        <Heading
          fontSize="28px"
          fontWeight={700}
          color="#12233f"
          mb="24px"
          fontFamily="'Inter', sans-serif"
        >
          Пост в Telegram
        </Heading>

        {/* State Switcher */}
        <HStack spacing="8px" mb="20px">
          <Text fontSize="13px" color="#52525b" fontWeight={500}>
            Состояние карточки:
          </Text>
          {(['data', 'error', 'waiting'] as CardState[]).map((s) => (
            <Button
              key={s}
              size="xs"
              variant={cardState === s ? 'solid' : 'outline'}
              bg={cardState === s ? '#3b6ea0' : 'transparent'}
              color={cardState === s ? 'white' : '#3b6ea0'}
              borderColor="#a6c2de"
              borderRadius="6px"
              fontSize="12px"
              fontWeight={500}
              _hover={{ bg: cardState === s ? '#34608c' : '#f0f5fa' }}
              onClick={() => setCardState(s)}
            >
              {s === 'data'
                ? '📊 Данные'
                : s === 'error'
                  ? '❌ Ошибка'
                  : '⏳ Ожидание'}
            </Button>
          ))}
        </HStack>

        {/* Link Info Card */}
        <Box
          bg="white"
          borderRadius="16px"
          p="28px 32px"
          mb="24px"
          boxShadow="0px 1px 4px rgba(29, 79, 145, 0.05)"
        >
          <Flex justify="space-between" align="flex-start" mb="20px">
            <Badge
              px="16px"
              py="6px"
              borderRadius="8px"
              fontSize="13px"
              fontWeight={500}
              color="#16a34a"
              bg="#f0fdf4"
              border="1px solid #bbf7d0"
              textTransform="none"
            >
              активна
            </Badge>
            <HStack spacing="4px">
              <IconButton
                aria-label="QR"
                icon={<Text fontSize="16px">⊞</Text>}
                variant="ghost"
                size="sm"
                color="#a1a1aa"
                _hover={{ color: '#3b6ea0', bg: '#f0f5fa' }}
              />
              <IconButton
                aria-label="More"
                icon={<Text>⋯</Text>}
                variant="ghost"
                size="sm"
                color="#a1a1aa"
                _hover={{ color: '#3b6ea0', bg: '#f0f5fa' }}
              />
            </HStack>
          </Flex>

          {/* Only show full info on data state, simplified on error/waiting */}
          {cardState === 'data' ? (
            <>
              <Flex gap="40px" mb="16px" flexWrap="wrap">
                <Box>
                  <Text fontSize="12px" color="#a1a1aa" mb="4px">
                    Короткая ссылка
                  </Text>
                  <HStack spacing="8px">
                    <Text fontSize="14px" color="#3b6ea0" fontWeight={500}>
                      omni/fbl2V
                    </Text>
                    <IconButton
                      aria-label="Copy short"
                      icon={<CopyIcon />}
                      variant="ghost"
                      size="xs"
                      color="#a1a1aa"
                      _hover={{ color: '#3b6ea0' }}
                    />
                  </HStack>
                </Box>
                <Box>
                  <Text fontSize="12px" color="#a1a1aa" mb="4px">
                    Целевой URL
                  </Text>
                  <HStack spacing="8px">
                    <Text
                      fontSize="14px"
                      color="#52525b"
                      noOfLines={1}
                      maxW="500px"
                    >
                      https://shop.example.ru/landing/email?utm_source=omninotice&utm_medium=email
                    </Text>
                    <IconButton
                      aria-label="Copy target"
                      icon={<CopyIcon />}
                      variant="ghost"
                      size="xs"
                      color="#a1a1aa"
                      _hover={{ color: '#3b6ea0' }}
                    />
                  </HStack>
                </Box>
              </Flex>

              <Box mb="16px">
                <Text fontSize="12px" color="#a1a1aa" mb="4px">
                  Описание
                </Text>
                <Text fontSize="14px" color="#12233f">
                  Для отслеживания рекламной кампании по акции «Черная пятница»
                </Text>
              </Box>

              <Box mb="16px">
                <Text fontSize="12px" color="#a1a1aa" mb="6px">
                  Теги
                </Text>
                <HStack spacing="6px">
                  {mockLinkDetail.tags.map((tag, i) => (
                    <Tag
                      key={i}
                      size="sm"
                      bg="#e6f0fa"
                      color="#3b6ea0"
                      borderRadius="6px"
                      fontSize="12px"
                      fontWeight={500}
                    >
                      {tag}
                    </Tag>
                  ))}
                </HStack>
              </Box>

              <Box mb="16px">
                <Text fontSize="12px" color="#a1a1aa" mb="4px">
                  Кампания
                </Text>
                <Text fontSize="14px" color="#12233f" fontStyle="italic">
                  Без кампании
                </Text>
              </Box>

              <Flex gap="40px">
                <Box>
                  <Text fontSize="12px" color="#a1a1aa" mb="4px">
                    Создана
                  </Text>
                  <Text fontSize="14px" color="#12233f">
                    07.09.2026
                  </Text>
                </Box>
                <Box>
                  <Text fontSize="12px" color="#a1a1aa" mb="4px">
                    Изменена
                  </Text>
                  <Text fontSize="14px" color="#12233f">
                    —
                  </Text>
                </Box>
              </Flex>
            </>
          ) : (
            <>
              <Box mb="16px">
                <Text fontSize="12px" color="#a1a1aa" mb="4px">
                  Описание
                </Text>
                <Text fontSize="14px" color="#12233f">
                  Для отслеживания рекламной кампании по акции «Черная пятница»
                </Text>
              </Box>

              <Flex gap="40px" mb="16px" flexWrap="wrap">
                <Box>
                  <Text fontSize="12px" color="#a1a1aa" mb="4px">
                    Короткая ссылка
                  </Text>
                  <HStack spacing="8px">
                    <Text fontSize="14px" color="#3b6ea0" fontWeight={500}>
                      omni/fbl2V
                    </Text>
                    <IconButton
                      aria-label="Copy short"
                      icon={<CopyIcon />}
                      variant="ghost"
                      size="xs"
                      color="#a1a1aa"
                      _hover={{ color: '#3b6ea0' }}
                    />
                  </HStack>
                </Box>
                <Box>
                  <Text fontSize="12px" color="#a1a1aa" mb="4px">
                    Исходный URL
                  </Text>
                  <HStack spacing="8px">
                    <Text
                      fontSize="14px"
                      color="#52525b"
                      noOfLines={1}
                      maxW="500px"
                    >
                      https://shop.example.ru/landing/email?utm_source=omninotice&utm_medium=email
                    </Text>
                    <IconButton
                      aria-label="Copy target"
                      icon={<CopyIcon />}
                      variant="ghost"
                      size="xs"
                      color="#a1a1aa"
                      _hover={{ color: '#3b6ea0' }}
                    />
                  </HStack>
                </Box>
              </Flex>

              <Box mb="16px">
                <Text fontSize="12px" color="#a1a1aa" mb="6px">
                  Теги
                </Text>
                <HStack spacing="6px">
                  {mockLinkDetail.tags.map((tag, i) => (
                    <Tag
                      key={i}
                      size="sm"
                      bg="#e6f0fa"
                      color="#3b6ea0"
                      borderRadius="6px"
                      fontSize="12px"
                      fontWeight={500}
                    >
                      {tag}
                    </Tag>
                  ))}
                </HStack>
              </Box>

              <Flex gap="40px">
                <Box>
                  <Text fontSize="12px" color="#a1a1aa" mb="4px">
                    Создана
                  </Text>
                  <Text fontSize="14px" color="#12233f">
                    07.09.2026
                  </Text>
                </Box>
                <Box>
                  <Text fontSize="12px" color="#a1a1aa" mb="4px">
                    Изменена
                  </Text>
                  <Text fontSize="14px" color="#12233f">
                    —
                  </Text>
                </Box>
              </Flex>
            </>
          )}
        </Box>

        {/* Statistics Section */}
        {cardState === 'data' && (
          <Box>
            {/* Period Selector */}
            <Flex align="center" gap="16px" mb="24px">
              <Select
                maxW="180px"
                bg="white"
                borderColor="#e2e8f0"
                borderRadius="10px"
                fontSize="14px"
                _hover={{ borderColor: '#a6c2de' }}
                defaultValue="7days"
              >
                <option value="7days">Последние 7 дней</option>
                <option value="30days">Последние 30 дней</option>
                <option value="90days">Последние 90 дней</option>
              </Select>
              <Text fontSize="14px" color="#52525b">
                📅 {STATS_PERIOD}
              </Text>
              <Box flex={1} />
              <Button
                variant="outline"
                borderColor="#3b6ea0"
                color="#3b6ea0"
                fontSize="14px"
                fontWeight={500}
                borderRadius="10px"
                _hover={{ bg: '#f0f5fa' }}
                onClick={() => setIsExportModalOpen(true)}
              >
                Экспорт в CSV/Excel
              </Button>
            </Flex>

            {/* Stats Cards */}
            <Flex gap="16px" mb="32px" flexWrap="wrap">
              {mockStatCards.map((stat) => (
                <Box
                  key={stat.label}
                  bg="white"
                  borderRadius="12px"
                  p="20px 24px"
                  flex="1"
                  minW="180px"
                  border="1px solid #e2e8f0"
                >
                  <Text fontSize="13px" color="#a1a1aa" mb="6px">
                    {stat.label}
                  </Text>
                  <Text fontSize="28px" fontWeight={700} color="#12233f">
                    {stat.value}
                  </Text>
                  {stat.sub && (
                    <Text fontSize="12px" color="#a1a1aa" mt="2px">
                      {stat.sub}
                    </Text>
                  )}
                </Box>
              ))}
            </Flex>

            {/* Daily Chart */}
            <Box
              bg="white"
              borderRadius="12px"
              p="24px"
              mb="24px"
              border="1px solid #e2e8f0"
            >
              <Heading
                fontSize="18px"
                fontWeight={700}
                color="#12233f"
                mb="20px"
                fontFamily="'Inter', sans-serif"
              >
                Посуточная динамика переходов
              </Heading>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={mockDailyData} barCategoryGap="30%">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f0f0f5"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#e2e8f0' }}
                  />
                  <YAxis
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, 300]}
                  />
                  <RechartsTooltip />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
                    <LabelList
                      dataKey="value"
                      position="top"
                      fontSize={12}
                      fill="#3b6ea0"
                      fontWeight={600}
                    />
                    {mockDailyData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={entry.value === 0 ? '#e2e8f0' : '#2d547b'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>

            {/* Hourly Chart */}
            <Box
              bg="white"
              borderRadius="12px"
              p="24px"
              border="1px solid #e2e8f0"
            >
              <Heading
                fontSize="18px"
                fontWeight={700}
                color="#12233f"
                mb="20px"
                fontFamily="'Inter', sans-serif"
              >
                Почасовая динамика переходов
              </Heading>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={mockHourlyData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f0f0f5"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="time"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: '#e2e8f0' }}
                  />
                  <YAxis
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, 30]}
                  />
                  <RechartsTooltip />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#3b6ea0"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#3b6ea0' }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Box>
        )}

        {cardState === 'error' && (
          <Box
            bg="white"
            borderRadius="16px"
            p="80px 40px"
            textAlign="center"
            boxShadow="0px 1px 4px rgba(29, 79, 145, 0.05)"
          >
            <Flex justify="center" mb="20px">
              <Flex
                w="56px"
                h="56px"
                borderRadius="full"
                bg="#fef2f2"
                align="center"
                justify="center"
              >
                <Text fontSize="24px">📊</Text>
              </Flex>
            </Flex>
            <Text fontSize="18px" fontWeight={700} color="#12233f" mb="8px">
              Не удалось загрузить данные
            </Text>
            <Text fontSize="14px" color="#52525b" mb="24px">
              Проверьте соединение и повторите. Ничего не потеряется.
            </Text>
            <Button
              bg="#3b6ea0"
              color="white"
              fontSize="14px"
              fontWeight={600}
              borderRadius="10px"
              px="28px"
              h="44px"
              _hover={{ bg: '#34608c' }}
              _active={{ bg: '#2d547b' }}
              onClick={() => setCardState('data')}
            >
              Повторить
            </Button>
          </Box>
        )}

        {cardState === 'waiting' && (
          <Box
            bg="white"
            borderRadius="16px"
            p="80px 40px"
            textAlign="center"
            boxShadow="0px 1px 4px rgba(29, 79, 145, 0.05)"
          >
            <Flex justify="center" mb="20px">
              <Flex
                w="56px"
                h="56px"
                borderRadius="full"
                bg="#e6f0fa"
                align="center"
                justify="center"
              >
                <Text fontSize="24px">📊</Text>
              </Flex>
            </Flex>
            <Text fontSize="18px" fontWeight={700} color="#12233f" mb="8px">
              Ссылка активна
            </Text>
            <Text fontSize="14px" color="#52525b">
              Статистика переходов появится здесь после первых кликов аудитории.
            </Text>
          </Box>
        )}
      </Box>

      {isExportModalOpen && (
        <ProgressModal
          title="Экспортируем отчет"
          successMessage="Отчет сформирован\nФайл за выбранный период экспортирован."
          onComplete={() => {
            exportStatsCsv(STATS_PERIOD);
            setIsExportModalOpen(false);
          }}
          onClose={() => setIsExportModalOpen(false)}
        />
      )}
    </Box>
  );
}
