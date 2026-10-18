import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Flex,
  Text,
  Avatar,
  HStack,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
} from '@chakra-ui/react';
import { ChevronRightIcon } from '@chakra-ui/icons';
import { useAuth } from '../../contexts/AuthContext';
import houseIcon from '../../assets/house.svg';

interface BreadcrumbEntry {
  label: string;
  path?: string;
}

interface DashboardHeaderProps {
  breadcrumbs: BreadcrumbEntry[];
}

const ProfileSettingsIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M9 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14.71 11.12a1.05 1.05 0 0 0 .21 1.16l.04.04a1.27 1.27 0 1 1-1.8 1.8l-.04-.04a1.05 1.05 0 0 0-1.16-.21 1.05 1.05 0 0 0-.64.96v.11a1.27 1.27 0 1 1-2.54 0v-.06a1.05 1.05 0 0 0-.69-.96 1.05 1.05 0 0 0-1.16.21l-.04.04a1.27 1.27 0 1 1-1.8-1.8l.04-.04a1.05 1.05 0 0 0 .21-1.16 1.05 1.05 0 0 0-.96-.64h-.11a1.27 1.27 0 1 1 0-2.54h.06a1.05 1.05 0 0 0 .96-.69 1.05 1.05 0 0 0-.21-1.16l-.04-.04a1.27 1.27 0 1 1 1.8-1.8l.04.04a1.05 1.05 0 0 0 1.16.21h.05a1.05 1.05 0 0 0 .64-.96v-.11a1.27 1.27 0 1 1 2.54 0v.06a1.05 1.05 0 0 0 .64.96 1.05 1.05 0 0 0 1.16-.21l.04-.04a1.27 1.27 0 1 1 1.8 1.8l-.04.04a1.05 1.05 0 0 0-.21 1.16v.05a1.05 1.05 0 0 0 .96.64h.11a1.27 1.27 0 1 1 0 2.54h-.06a1.05 1.05 0 0 0-.96.64Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const LogoutIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M6.75 15.75h-2.5A1.5 1.5 0 0 1 2.75 14.25V3.75a1.5 1.5 0 0 1 1.5-1.5h2.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 12.75 15.75 9 12 5.25M15.75 9H6.75"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function DashboardHeader({ breadcrumbs }: DashboardHeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleOpenProfile = () => {
    setMenuOpen(false);
    navigate('/dashboard/profile');
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <Flex
      align="center"
      justify="space-between"
      px="32px"
      py="16px"
      bg="white"
      borderBottom="1px solid #e2e8f0"
      fontFamily="'Inter', sans-serif"
      minH="64px"
    >
      {/* Breadcrumbs */}
      <Breadcrumb
        separator={<ChevronRightIcon color="#a1a1aa" />}
        fontSize="14px"
      >
        <BreadcrumbItem>
          <BreadcrumbLink
            onClick={() => navigate('/dashboard')}
            color="#3b6ea0"
            _hover={{ textDecoration: 'underline' }}
          >
            <img src={houseIcon} alt="House" />
          </BreadcrumbLink>
        </BreadcrumbItem>
        {breadcrumbs.map((crumb, i) => (
          <BreadcrumbItem key={i} isCurrentPage={i === breadcrumbs.length - 1}>
            <BreadcrumbLink
              onClick={() => crumb.path && navigate(crumb.path)}
              color={i === breadcrumbs.length - 1 ? '#52525b' : '#3b6ea0'}
              fontWeight={i === breadcrumbs.length - 1 ? 500 : 400}
              cursor={crumb.path ? 'pointer' : 'default'}
              _hover={crumb.path ? { textDecoration: 'underline' } : {}}
            >
              {crumb.label}
            </BreadcrumbLink>
          </BreadcrumbItem>
        ))}
      </Breadcrumb>

      {/* User block with profile dropdown (макет «Профиль пользователя-1») */}
      <Box position="relative" ref={menuRef}>
        <HStack
          as="button"
          type="button"
          spacing="10px"
          className="dashboard-header__user-btn"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          py="6px"
          px="8px"
          mx="-8px"
          borderRadius="8px"
          cursor="pointer"
          transition="background 0.15s"
          _hover={{ bg: '#f0f5fa' }}
        >
          <Avatar
            size="sm"
            name={user?.name}
            bg="#3b6ea0"
            color="white"
            fontSize="12px"
            fontWeight={600}
          />
          <Flex direction="column" align="flex-start">
            <Text
              fontSize="14px"
              fontWeight={600}
              color="#12233f"
              lineHeight="1.2"
            >
              {user?.name}
            </Text>
            <Text fontSize="12px" color="#52525b" lineHeight="1.2">
              {user?.email}
            </Text>
          </Flex>
          <svg
            width="10"
            height="6"
            viewBox="0 0 10 6"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              transform: menuOpen ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.15s',
            }}
          >
            <path
              d="M1 1l4 4 4-4"
              stroke="#12233f"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </HStack>

        {menuOpen && (
          <Box
            className="dashboard-header__menu"
            position="absolute"
            top="calc(100% + 6px)"
            right="0"
            minW="220px"
            bg="white"
            border="1px solid #e2ebf3"
            borderRadius="10px"
            boxShadow="0 12px 32px rgba(29, 79, 145, 0.12), 0 2px 8px rgba(29, 79, 145, 0.06)"
            p="6px"
            zIndex={50}
          >
            <Flex
              as="button"
              type="button"
              w="100%"
              align="center"
              gap="12px"
              px="12px"
              h="44px"
              className="dashboard-header__menu-item"
              color="#12233f"
              fontSize="14px"
              fontWeight={500}
              borderRadius="8px"
              cursor="pointer"
              transition="background 0.15s"
              _hover={{ bg: '#f8fafc' }}
              onClick={handleOpenProfile}
            >
              <ProfileSettingsIcon />
              Настройки профиля
            </Flex>
            <Flex
              as="button"
              type="button"
              w="100%"
              align="center"
              gap="12px"
              px="12px"
              h="44px"
              className="dashboard-header__menu-item"
              color="#12233f"
              fontSize="14px"
              fontWeight={500}
              borderRadius="8px"
              cursor="pointer"
              transition="background 0.15s"
              _hover={{ bg: '#f8fafc' }}
              onClick={handleLogout}
            >
              <LogoutIcon />
              Выйти
            </Flex>
          </Box>
        )}
      </Box>
    </Flex>
  );
}
