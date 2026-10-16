import { useState, useEffect, useRef } from 'react';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  FormControl,
  FormLabel,
  FormErrorMessage,
  FormHelperText,
  Input,
  Select,
  Button,
  Tag,
  TagLabel,
  TagCloseButton,
  Box,
  Flex,
  HStack,
  VStack,
  Text,
  Badge,
  IconButton,
  Wrap,
  WrapItem,
} from '@chakra-ui/react';
import { ArrowForwardIcon, ChevronDownIcon, CheckIcon } from '@chakra-ui/icons';
import { notify } from '../../services/notification';
import { createShortcut } from '../../utils/api';
import {
  createLink,
  ensureCampaignId,
  isApiConfigured,
} from '../../services/api';
import { mockLinks, mockCampaigns } from '../../mocks';
import type { LinkRow, ShortenModalProps } from '../../types';

export type { ShortenModalProps };

const DEFAULT_CAMPAIGNS = [
  'Без кампании',
  ...Array.from(
    new Set([
      ...mockCampaigns.map((c) => c.name),
      ...mockLinks.map((l) => l.campaign),
    ]),
  ).filter((name) => Boolean(name) && name !== 'Без кампании'),
];

const DEFAULT_TAGS = Array.from(
  new Set([
    ...mockLinks.flatMap((l) => l.tags),
    ...mockCampaigns.flatMap((c) => c.tags),
  ]),
)
  .filter(Boolean)
  .sort((a, b) => a.localeCompare(b, 'ru'));

function generateShortCode(): string {
  const chars =
    'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 5; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function ShortenModal({
  isOpen,
  onClose,
  onCreated,
  editLink = null,
  onEdited,
  campaigns = DEFAULT_CAMPAIGNS,
  availableTags = DEFAULT_TAGS,
}: ShortenModalProps) {
  const isEditMode = Boolean(editLink);
  const campaignOptions =
    campaigns && campaigns.length > 0 ? campaigns : DEFAULT_CAMPAIGNS;
  const finalCampaigns = [
    'Без кампании',
    ...campaignOptions.filter((c) => c !== 'Без кампании'),
  ];

  const [targetUrl, setTargetUrl] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [campaign, setCampaign] = useState('Без кампании');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTagFocused, setIsTagFocused] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const tagInputRef = useRef<HTMLInputElement>(null);
  const tagsWrapperRef = useRef<HTMLDivElement>(null);

  const resetForm = () => {
    setTargetUrl('');
    setName('');
    setDescription('');
    setTags([]);
    setTagInput('');
    setCampaign('Без кампании');
    setError(null);
    setIsSubmitting(false);
    setIsDropdownOpen(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  // Предзаполнение формы при открытии в режиме редактирования
  useEffect(() => {
    if (isOpen && editLink) {
      setName(editLink.name);
      setDescription(editLink.description || '');
      setTargetUrl(editLink.targetUrl);
      setTags([...editLink.tags]);
      setCampaign(editLink.campaign || 'Без кампании');
    }
  }, [isOpen, editLink]);

  // Закрытие выпадающего списка тегов при клике вне поля
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        tagsWrapperRef.current &&
        !tagsWrapperRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Добавление тега вручную
  const addTag = (val: string) => {
    const trimmed = val.trim().replace(/^,+|,+$/g, '');
    if (!trimmed) return;
    if (tags.length >= 5) {
      notify.error('Можно добавить не более 5-ти тегов');
      return;
    }
    if (tags.includes(trimmed)) {
      setTagInput('');
      return;
    }
    setTags((prev) => [...prev, trimmed]);
    setTagInput('');
  };

  // Выбор/снятие тега из списка
  const toggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setTags((prev) => prev.filter((t) => t !== tag));
    } else {
      if (tags.length >= 5) {
        notify.error('Можно выбрать не более 5-ти тегов');
        return;
      }
      setTags((prev) => [...prev, tag]);
      setTagInput('');
    }
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    } else if (e.key === 'Escape' && isDropdownOpen) {
      e.stopPropagation();
      setIsDropdownOpen(false);
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const filteredAvailableTags = availableTags.filter((tag) =>
    tag.toLowerCase().includes(tagInput.toLowerCase().trim()),
  );

  // Сохранение изменений (режим редактирования)
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLink) return;

    if (!name.trim()) {
      notify.error('Название ссылки обязательно');
      return;
    }

    const finalTags = [...tags];
    if (
      tagInput.trim() &&
      finalTags.length < 5 &&
      !finalTags.includes(tagInput.trim())
    ) {
      finalTags.push(tagInput.trim());
    }

    const updatedLink: LinkRow = {
      ...editLink,
      name: name.trim(),
      description: description.trim(),
      tags: finalTags,
    };

    onEdited?.(updatedLink);
    notify.success('Информация о ссылке успешно обновлена');
    handleClose();
  };

  // Валидация и отправка (режим создания)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditMode) {
      handleEditSubmit(e);
      return;
    }

    const trimmedUrl = targetUrl.trim();
    if (!trimmedUrl) {
      setError('Пожалуйста, укажите целевой URL');
      return;
    }

    // Проверка формата URL
    let formattedUrl = trimmedUrl;
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = `https://${formattedUrl}`;
    }

    try {
      new URL(formattedUrl);
    } catch {
      setError('Введите корректный URL (например, https://example.ru/landing)');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const finalTags = [...tags];
      if (
        tagInput.trim() &&
        finalTags.length < 5 &&
        !finalTags.includes(tagInput.trim())
      ) {
        finalTags.push(tagInput.trim());
      }

      // Создание через авторизованный API (с тегами и кампанией)
      if (isApiConfigured) {
        const campaignId = await ensureCampaignId(campaign);
        const created = await createLink({
          title: name.trim() || trimmedUrl,
          target: formattedUrl,
          description: description.trim(),
          tags: finalTags,
          campaign_id: campaignId,
        });
        notify.success('Ссылка успешно сокращена');
        onCreated?.({ ...created, campaign: campaign || 'Без кампании' });
        handleClose();
        return;
      }

      let shortcutCode = generateShortCode();

      // Попытка вызвать бэкенд, если он доступен
      try {
        const apiRes = await createShortcut(formattedUrl);
        if (apiRes?.shortcut) {
          shortcutCode = apiRes.shortcut;
        }
      } catch {
        // Если бэкенд оффлайн, используем локально сгенерированный код
      }

      const newLink: LinkRow = {
        id: String(Date.now()),
        name: name.trim() || trimmedUrl,
        description: description.trim(),
        shortUrl: `omni/${shortcutCode}`,
        shortcut: shortcutCode,
        targetUrl: formattedUrl,
        campaign: campaign || 'Без кампании',
        tags: finalTags,
        status: 'активна',
        clicks: 0,
      };

      notify.success('Ссылка успешно сокращена');
      onCreated?.(newLink);
      handleClose();
    } catch (err) {
      console.error('Ошибка при создании ссылки:', err);
      notify.error('Не удалось сократить ссылку');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      onCloseComplete={resetForm}
      size="lg"
      isCentered
      closeOnOverlayClick={!isSubmitting}
    >
      <ModalOverlay
        bg="rgba(18, 35, 63, 0.4)"
        backdropFilter="blur(3px)"
        transition="all 0.2s ease"
      />
      <ModalContent
        as="form"
        onSubmit={handleSubmit}
        borderRadius="16px"
        maxW="560px"
        mx="16px"
        bg="white"
        boxShadow="0 20px 40px -12px rgba(18, 35, 63, 0.16), 0 0 1px 1px rgba(18, 35, 63, 0.05)"
        overflow="hidden"
      >
        {/* Заголовок и кнопка закрытия */}
        <ModalHeader
          fontSize="20px"
          fontWeight={700}
          color="#12233f"
          pt="24px"
          px="28px"
          pb="12px"
        >
          {isEditMode
            ? 'Редактирование информации о ссылке'
            : 'Сократить ссылку'}
        </ModalHeader>
        <ModalCloseButton
          top="20px"
          right="20px"
          color="#64748b"
          _hover={{ bg: '#f1f5f9', color: '#12233f' }}
          borderRadius="8px"
          isDisabled={isSubmitting}
        />

        {/* Тело модального окна */}
        <ModalBody px="28px" py="12px">
          <VStack spacing="18px" align="stretch">
            {/* Целевой URL (создание) или Read-only инфо-блок (редактирование) */}
            {isEditMode && editLink ? (
              <Box bg="#f8fafc" borderRadius="12px" p="16px 20px">
                <Box mb="10px">
                  <Text fontSize="14px" color="#64748b" mb="2px">
                    Короткий URL
                  </Text>
                  <Text fontSize="16px" fontWeight={600} color="#2b6cb0">
                    {editLink.shortUrl}
                  </Text>
                </Box>
                <Box>
                  <Text fontSize="14px" color="#64748b" mb="2px">
                    Целевой URL
                  </Text>
                  <Text fontSize="14px" color="#334155" wordBreak="break-all">
                    {editLink.targetUrl}
                  </Text>
                </Box>
              </Box>
            ) : (
              <FormControl isRequired isInvalid={!!error}>
                <FormLabel
                  fontSize="14px"
                  fontWeight={600}
                  color="#12233f"
                  mb="6px"
                >
                  Целевой URL
                </FormLabel>
                <Input
                  value={targetUrl}
                  onChange={(e) => {
                    setTargetUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://example.ru/landing"
                  autoFocus
                  h="46px"
                  bg={error ? '#fef2f2' : '#f8fafc'}
                  borderColor={error ? '#ef4444' : '#e2e8f0'}
                  borderRadius="10px"
                  fontSize="14px"
                  color="#12233f"
                  _placeholder={{ color: '#94a3b8' }}
                  _hover={{ borderColor: error ? '#ef4444' : '#cbd5e1' }}
                  _focus={{
                    bg: 'white',
                    borderColor: error ? '#ef4444' : '#3b6ea0',
                    boxShadow: error
                      ? '0 0 0 1px #ef4444'
                      : '0 0 0 1px #3b6ea0',
                  }}
                />
                {error ? (
                  <FormErrorMessage fontSize="12px" color="#ef4444" mt="6px">
                    {error}
                  </FormErrorMessage>
                ) : (
                  <FormHelperText fontSize="12px" color="#64748b" mt="6px">
                    Адрес, на который будет вести короткая ссылка. Формат
                    http:// или https://
                  </FormHelperText>
                )}
              </FormControl>
            )}

            {/* Название ссылки */}
            <FormControl>
              <FormLabel
                fontSize="14px"
                fontWeight={600}
                color="#12233f"
                mb="6px"
              >
                Название ссылки
              </FormLabel>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например, Пост в Telegram-канале"
                h="46px"
                bg="#f8fafc"
                borderColor="#e2e8f0"
                borderRadius="10px"
                fontSize="14px"
                color="#12233f"
                _placeholder={{ color: '#94a3b8' }}
                _hover={{ borderColor: '#cbd5e1' }}
                _focus={{
                  bg: 'white',
                  borderColor: '#3b6ea0',
                  boxShadow: '0 0 0 1px #3b6ea0',
                }}
              />
              <FormHelperText fontSize="12px" color="#64748b" mt="6px">
                Показывается в реестре и участвует в поиске.
              </FormHelperText>
            </FormControl>

            {/* Описание ссылки */}
            <FormControl>
              <FormLabel
                fontSize="14px"
                fontWeight={600}
                color="#12233f"
                mb="6px"
              >
                Описание ссылки
              </FormLabel>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Например, Для отслеживания рекламной кампании по акции «Название акции»"
                h="46px"
                bg="#f8fafc"
                borderColor="#e2e8f0"
                borderRadius="10px"
                fontSize="14px"
                color="#12233f"
                _placeholder={{ color: '#94a3b8' }}
                _hover={{ borderColor: '#cbd5e1' }}
                _focus={{
                  bg: 'white',
                  borderColor: '#3b6ea0',
                  boxShadow: '0 0 0 1px #3b6ea0',
                }}
              />
              <FormHelperText fontSize="12px" color="#64748b" mt="6px">
                Показывается в реестре, чтобы вы не забыли назначение ссылки.
              </FormHelperText>
            </FormControl>

            {/* Теги */}
            <FormControl>
              <Flex justify="space-between" align="center" mb="6px">
                <FormLabel
                  fontSize="14px"
                  fontWeight={600}
                  color="#12233f"
                  mb="0"
                >
                  Теги
                </FormLabel>
                {tags.length > 0 && (
                  <Badge
                    colorScheme="blue"
                    variant="subtle"
                    fontSize="11px"
                    borderRadius="full"
                    px="2"
                    py="0.5"
                  >
                    Выбрано: {tags.length} из 5
                  </Badge>
                )}
              </Flex>

              <Box position="relative" ref={tagsWrapperRef}>
                <Flex
                  minH="46px"
                  w="100%"
                  p="6px 36px 6px 12px"
                  bg={isTagFocused || isDropdownOpen ? 'white' : '#f8fafc'}
                  border="1px solid"
                  borderColor={
                    isTagFocused || isDropdownOpen ? '#3b6ea0' : '#e2e8f0'
                  }
                  boxShadow={
                    isTagFocused || isDropdownOpen
                      ? '0 0 0 1px #3b6ea0'
                      : 'none'
                  }
                  borderRadius="10px"
                  wrap="wrap"
                  align="center"
                  gap="6px"
                  cursor="text"
                  transition="all 0.15s ease"
                  _hover={{
                    borderColor:
                      isTagFocused || isDropdownOpen ? '#3b6ea0' : '#cbd5e1',
                  }}
                  onClick={() => {
                    tagInputRef.current?.focus();
                    setIsDropdownOpen(true);
                  }}
                >
                  {tags.map((tag) => (
                    <Tag
                      key={tag}
                      size="md"
                      borderRadius="6px"
                      bg="#e6f0fa"
                      color="#2b6cb0"
                      fontWeight={500}
                      fontSize="12px"
                      py="3px"
                      px="8px"
                    >
                      <TagLabel>{tag}</TagLabel>
                      <TagCloseButton
                        onClick={(e) => {
                          e.stopPropagation();
                          removeTag(tag);
                        }}
                        aria-label={`Удалить тег ${tag}`}
                      />
                    </Tag>
                  ))}

                  {tags.length < 5 && (
                    <Input
                      ref={tagInputRef}
                      variant="unstyled"
                      flex="1"
                      minW="160px"
                      h="32px"
                      fontSize="14px"
                      color="#12233f"
                      _placeholder={{ color: '#94a3b8' }}
                      placeholder={
                        tags.length === 0
                          ? 'Введите или выберите тег...'
                          : 'Ещё тег...'
                      }
                      value={tagInput}
                      onChange={(e) => {
                        setTagInput(e.target.value);
                        setIsDropdownOpen(true);
                      }}
                      onKeyDown={handleTagKeyDown}
                      onFocus={() => {
                        setIsTagFocused(true);
                        setIsDropdownOpen(true);
                      }}
                      onBlur={() => setIsTagFocused(false)}
                    />
                  )}

                  <IconButton
                    aria-label="Показать список тегов"
                    icon={
                      <ChevronDownIcon
                        boxSize={4}
                        transform={isDropdownOpen ? 'rotate(180deg)' : 'none'}
                        transition="transform 0.15s ease"
                      />
                    }
                    position="absolute"
                    right="8px"
                    top="50%"
                    transform="translateY(-50%)"
                    variant="ghost"
                    size="xs"
                    color="#64748b"
                    _hover={{ bg: '#e2e8f0', color: '#12233f' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsDropdownOpen((prev) => !prev);
                      tagInputRef.current?.focus();
                    }}
                  />
                </Flex>

                {/* Выпадающий список выбора из множества тегов */}
                {isDropdownOpen && (
                  <Box
                    position="absolute"
                    top="calc(100% + 6px)"
                    left={0}
                    right={0}
                    bg="white"
                    border="1px solid"
                    borderColor="#e2e8f0"
                    borderRadius="12px"
                    boxShadow="0 14px 28px -6px rgba(18, 35, 63, 0.15), 0 4px 10px rgba(18, 35, 63, 0.05)"
                    zIndex={30}
                    p="12px 14px"
                    maxH="230px"
                    overflowY="auto"
                  >
                    <Flex justify="space-between" align="center" mb="8px">
                      <Text fontSize="12px" fontWeight={600} color="#64748b">
                        Теги из тестовых данных ({filteredAvailableTags.length})
                      </Text>
                      <Badge
                        colorScheme="blue"
                        variant="subtle"
                        fontSize="11px"
                        borderRadius="full"
                        px="2"
                        py="0.5"
                      >
                        Выбрано: {tags.length} из 5
                      </Badge>
                    </Flex>

                    <Wrap spacing="6px">
                      {filteredAvailableTags.map((tag) => {
                        const isSelected = tags.includes(tag);
                        return (
                          <WrapItem key={tag}>
                            <Button
                              size="xs"
                              variant="outline"
                              borderRadius="8px"
                              fontSize="12px"
                              fontWeight={isSelected ? 600 : 500}
                              bg={isSelected ? '#e6f0fa' : '#f8fafc'}
                              color={isSelected ? '#2b6cb0' : '#12233f'}
                              borderColor={isSelected ? '#bee3f8' : '#e2e8f0'}
                              leftIcon={
                                isSelected ? (
                                  <CheckIcon boxSize="10px" />
                                ) : undefined
                              }
                              _hover={{
                                bg: isSelected ? '#e6f0fa' : '#edf2f7',
                                borderColor: isSelected ? '#bee3f8' : '#cbd5e1',
                                color: '#2b6cb0',
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleTag(tag);
                              }}
                            >
                              {tag}
                            </Button>
                          </WrapItem>
                        );
                      })}
                    </Wrap>

                    {tagInput.trim() &&
                      !filteredAvailableTags.includes(tagInput.trim()) && (
                        <Box
                          mt="10px"
                          pt="8px"
                          borderTop="1px solid"
                          borderColor="#f1f5f9"
                        >
                          <Button
                            size="sm"
                            variant="ghost"
                            w="100%"
                            justifyContent="flex-start"
                            bg="#f0f7ff"
                            border="1px dashed"
                            borderColor="#bee3f8"
                            color="#2b6cb0"
                            fontSize="13px"
                            fontWeight={500}
                            _hover={{ bg: '#e3effd' }}
                            onClick={() => addTag(tagInput)}
                          >
                            Добавить новый тег: «{tagInput.trim()}» ↵
                          </Button>
                        </Box>
                      )}

                    {filteredAvailableTags.length === 0 && !tagInput.trim() && (
                      <Text
                        py={3}
                        fontSize="13px"
                        color="#94a3b8"
                        textAlign="center"
                      >
                        Нет доступных тегов
                      </Text>
                    )}
                  </Box>
                )}
              </Box>

              <FormHelperText fontSize="12px" color="#64748b" mt="6px">
                Выберите из списка или введите через запятую/Enter до 5-ти
                тегов. Тегами удобно размечать назначение ссылки.
              </FormHelperText>
            </FormControl>

            {/* Кампания (только в режиме создания) */}
            {!isEditMode && (
              <FormControl>
                <FormLabel
                  fontSize="14px"
                  fontWeight={600}
                  color="#12233f"
                  mb="6px"
                >
                  Кампания
                </FormLabel>
                <Select
                  value={campaign}
                  onChange={(e) => setCampaign(e.target.value)}
                  h="46px"
                  bg="#f8fafc"
                  borderColor="#e2e8f0"
                  borderRadius="10px"
                  fontSize="14px"
                  color="#12233f"
                  _hover={{ borderColor: '#cbd5e1' }}
                  _focus={{
                    bg: 'white',
                    borderColor: '#3b6ea0',
                    boxShadow: '0 0 0 1px #3b6ea0',
                  }}
                >
                  {finalCampaigns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <FormHelperText fontSize="12px" color="#64748b" mt="6px">
                  Ссылку можно добавить в кампанию позже.
                </FormHelperText>
              </FormControl>
            )}
          </VStack>
        </ModalBody>

        {/* Действия футера */}
        <ModalFooter px="28px" pt="18px" pb="24px">
          <HStack spacing="12px">
            <Button
              variant="ghost"
              color="#12233f"
              fontSize="14px"
              fontWeight={500}
              h="44px"
              px="18px"
              borderRadius="10px"
              _hover={{ bg: '#f1f5f9' }}
              onClick={handleClose}
              isDisabled={isSubmitting}
            >
              Отмена
            </Button>
            <Button
              type="submit"
              bg="#2b6cb0"
              color="white"
              fontSize="14px"
              fontWeight={600}
              h="44px"
              px="22px"
              borderRadius="10px"
              _hover={{ bg: '#235993' }}
              _active={{ bg: '#1c4776' }}
              isLoading={isSubmitting}
              loadingText="Сокращение..."
              rightIcon={<ArrowForwardIcon />}
            >
              {isEditMode ? 'Сохранить изменения' : 'Сократить'}
            </Button>
          </HStack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

export default ShortenModal;
