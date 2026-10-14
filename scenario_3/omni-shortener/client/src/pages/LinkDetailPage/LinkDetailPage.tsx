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
          color="var(--text)"
          mb="24px"
          fontFamily="'Inter', sans-serif"
        >
          Пост в Telegram
        </Heading>

        {/* State Switcher */}
        <HStack spacing="8px" mb="20px">
          <Text fontSize="13px" color="var(--text-secondary)" fontWeight={500}>
            Состояние карточки:
          </Text>
          {(['data', 'error', 'waiting'] as CardState[]).map((s) => (
            <Button
              key={s}
              size="xs"
              variant={cardState === s ? 'solid' : 'outline'}
              bg={cardState === s ? 'var(--primary)' : 'transparent'}
              color={cardState === s ? 'white' : 'var(--primary)'}
              borderColor="var(--btn-outline)"
              borderRadius="6px"
              fontSize="12px"
              fontWeight={500}
              _hover={{
                bg:
                  cardState === s ? 'var(--btn-hover)' : 'var(--slate-50-alt)',
              }}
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
              color="var(--green-600)"
              bg="var(--icon-btn-hover)"
              border="1px solid var(--green-200)"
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
                color="var(--text-placeholder)"
                _hover={{ color: 'var(--primary)', bg: 'var(--slate-50-alt)' }}
              />
              <IconButton
                aria-label="More"
                icon={<Text>⋯</Text>}
                variant="ghost"
                size="sm"
                color="var(--text-placeholder)"
                _hover={{ color: 'var(--primary)', bg: 'var(--slate-50-alt)' }}
              />
            </HStack>
          </Flex>

          {/* Only show full info on data state, simplified on error/waiting */}
          {cardState === 'data' ? (
            <>
              <Flex gap="40px" mb="16px" flexWrap="wrap">
                <Box>
                  <Text
                    fontSize="12px"
                    color="var(--text-placeholder)"
                    mb="4px"
                  >
                    Короткая ссылка
                  </Text>
                  <HStack spacing="8px">
                    <Text
                      fontSize="14px"
                      color="var(--primary)"
                      fontWeight={500}
                    >
                      omni/fbl2V
                    </Text>
                    <IconButton
                      aria-label="Copy short"
                      icon={<CopyIcon />}
                      variant="ghost"
                      size="xs"
                      color="var(--text-placeholder)"
                      _hover={{ color: 'var(--primary)' }}
                    />
                  </HStack>
                </Box>
                <Box>
                  <Text
                    fontSize="12px"
                    color="var(--text-placeholder)"
                    mb="4px"
                  >
                    Целевой URL
                  </Text>
                  <HStack spacing="8px">
                    <Text
                      fontSize="14px"
                      color="var(--text-secondary)"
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
                      color="var(--text-placeholder)"
                      _hover={{ color: 'var(--primary)' }}
                    />
                  </HStack>
                </Box>
              </Flex>

              <Box mb="16px">
                <Text fontSize="12px" color="var(--text-placeholder)" mb="4px">
                  Описание
                </Text>
                <Text fontSize="14px" color="var(--text)">
                  Для отслеживания рекламной кампании по акции «Черная пятница»
                </Text>
              </Box>

              <Box mb="16px">
                <Text fontSize="12px" color="var(--text-placeholder)" mb="6px">
                  Теги
                </Text>
                <HStack spacing="6px">
                  {mockLinkDetail.tags.map((tag, i) => (
                    <Tag
                      key={i}
                      size="sm"
                      bg="var(--sky-50)"
                      color="var(--primary)"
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
                <Text fontSize="12px" color="var(--text-placeholder)" mb="4px">
                  Кампания
                </Text>
                <Text fontSize="14px" color="var(--text)" fontStyle="italic">
                  Без кампании
                </Text>
              </Box>

              <Flex gap="40px">
                <Box>
                  <Text
                    fontSize="12px"
                    color="var(--text-placeholder)"
                    mb="4px"
                  >
                    Создана
                  </Text>
                  <Text fontSize="14px" color="var(--text)">
                    07.09.2026
                  </Text>
                </Box>
                <Box>
                  <Text
                    fontSize="12px"
                    color="var(--text-placeholder)"
                    mb="4px"
                  >
                    Изменена
                  </Text>
                  <Text fontSize="14px" color="var(--text)">
                    —
                  </Text>
                </Box>
              </Flex>
            </>
          ) : (
            <>
              <Box mb="16px">
                <Text fontSize="12px" color="var(--text-placeholder)" mb="4px">
                  Описание
                </Text>
                <Text fontSize="14px" color="var(--text)">
                  Для отслеживания рекламной кампании по акции «Черная пятница»
                </Text>
              </Box>

              <Flex gap="40px" mb="16px" flexWrap="wrap">
                <Box>
                  <Text
                    fontSize="12px"
                    color="var(--text-placeholder)"
                    mb="4px"
                  >
                    Короткая ссылка
                  </Text>
                  <HStack spacing="8px">
                    <Text
                      fontSize="14px"
                      color="var(--primary)"
                      fontWeight={500}
                    >
                      omni/fbl2V
                    </Text>
                    <IconButton
                      aria-label="Copy short"
                      icon={<CopyIcon />}
                      variant="ghost"
                      size="xs"
                      color="var(--text-placeholder)"
                      _hover={{ color: 'var(--primary)' }}
                    />
                  </HStack>
                </Box>
                <Box>
                  <Text
                    fontSize="12px"
                    color="var(--text-placeholder)"
                    mb="4px"
                  >
                    Исходный URL
                  </Text>
                  <HStack spacing="8px">
                    <Text
                      fontSize="14px"
                      color="var(--text-secondary)"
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
                      color="var(--text-placeholder)"
                      _hover={{ color: 'var(--primary)' }}
                    />
                  </HStack>
                </Box>
              </Flex>

              <Box mb="16px">
                <Text fontSize="12px" color="var(--text-placeholder)" mb="6px">
                  Теги
                </Text>
                <HStack spacing="6px">
                  {mockLinkDetail.tags.map((tag, i) => (
                    <Tag
                      key={i}
                      size="sm"
                      bg="var(--sky-50)"
                      color="var(--primary)"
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
                  <Text
                    fontSize="12px"
                    color="var(--text-placeholder)"
                    mb="4px"
                  >
                    Создана
                  </Text>
                  <Text fontSize="14px" color="var(--text)">
                    07.09.2026
                  </Text>
                </Box>
                <Box>
                  <Text
                    fontSize="12px"
                    color="var(--text-placeholder)"
                    mb="4px"
                  >
                    Изменена
                  </Text>
                  <Text fontSize="14px" color="var(--text)">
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
                borderColor="var(--slate-200)"
                borderRadius="10px"
                fontSize="14px"
                _hover={{ borderColor: 'var(--btn-outline)' }}
                defaultValue="7days"
              >
                <option value="7days">Последние 7 дней</option>
                <option value="30days">Последние 30 дней</option>
                <option value="90days">Последние 90 дней</option>
              </Select>
              <Text fontSize="14px" color="var(--text-secondary)">
                📅 {STATS_PERIOD}
              </Text>
              <Box flex={1} />
              <Button
                variant="outline"
                borderColor="var(--primary)"
                color="var(--primary)"
                fontSize="14px"
                fontWeight={500}
                borderRadius="10px"
                _hover={{ bg: 'var(--slate-50-alt)' }}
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
                  border="1px solid var(--slate-200)"
                >
                  <Text
                    fontSize="13px"
                    color="var(--text-placeholder)"
                    mb="6px"
                  >
                    {stat.label}
                  </Text>
                  <Text fontSize="28px" fontWeight={700} color="var(--text)">
                    {stat.value}
                  </Text>
                  {stat.sub && (
                    <Text
                      fontSize="12px"
                      color="var(--text-placeholder)"
                      mt="2px"
                    >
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
              border="1px solid var(--slate-200)"
            >
              <Heading
                fontSize="18px"
                fontWeight={700}
                color="var(--text)"
                mb="20px"
                fontFamily="'Inter', sans-serif"
              >
                Посуточная динамика переходов
              </Heading>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={mockDailyData} barCategoryGap="30%">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--gray-50)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--slate-200)' }}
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
                      fill="var(--primary)"
                      fontWeight={600}
                    />
                    {mockDailyData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={
                          entry.value === 0
                            ? 'var(--slate-200)'
                            : 'var(--text-link)'
                        }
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
              border="1px solid var(--slate-200)"
            >
              <Heading
                fontSize="18px"
                fontWeight={700}
                color="var(--text)"
                mb="20px"
                fontFamily="'Inter', sans-serif"
              >
                Почасовая динамика переходов
              </Heading>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={mockHourlyData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--gray-50)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="time"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--slate-200)' }}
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
                    stroke="var(--primary)"
                    strokeWidth={2}
                    dot={{ r: 3, fill: 'var(--primary)' }}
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
                bg="var(--red-50)"
                align="center"
                justify="center"
              >
                <Text fontSize="24px">📊</Text>
              </Flex>
            </Flex>
            <Text fontSize="18px" fontWeight={700} color="var(--text)" mb="8px">
              Не удалось загрузить данные
            </Text>
            <Text fontSize="14px" color="var(--text-secondary)" mb="24px">
              Проверьте соединение и повторите. Ничего не потеряется.
            </Text>
            <Button
              bg="var(--primary)"
              color="white"
              fontSize="14px"
              fontWeight={600}
              borderRadius="10px"
              px="28px"
              h="44px"
              _hover={{ bg: 'var(--btn-hover)' }}
              _active={{ bg: 'var(--text-link)' }}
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
                bg="var(--sky-50)"
                align="center"
                justify="center"
              >
                <Text fontSize="24px">📊</Text>
              </Flex>
            </Flex>
            <Text fontSize="18px" fontWeight={700} color="var(--text)" mb="8px">
              Ссылка активна
            </Text>
            <Text fontSize="14px" color="var(--text-secondary)">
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
