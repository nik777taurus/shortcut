import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Flex,
  Text,
  Image,
  VStack,
  Icon,
  Collapse,
  Button,
} from '@chakra-ui/react';
import { ChevronDownIcon, ChevronUpIcon } from '@chakra-ui/icons';
import { useState } from 'react';
import logoImage from '../../assets/logo.svg';
import './Sidebar.scss';

interface NavItem {
  label: string;
  icon: string;
  path?: string;
  children?: { label: string; path: string }[];
  disabled?: boolean;
}

const navItems: NavItem[] = [
  { label: 'Обзор', icon: '⊞', path: '/dashboard/overview' },
  { label: 'Контакты', icon: '👤', disabled: true },
  {
    label: 'Рассылки',
    icon: '✉',
    children: [],
    disabled: true,
  },
  { label: 'История', icon: '⏱', disabled: true },
  { label: 'Шаблоны', icon: '📄', disabled: true },
  {
    label: 'Короткие ссылки',
    icon: '🔗',
    children: [
      { label: 'Кампании', path: '/dashboard/campaigns' },
      { label: 'Короткие ссылки', path: '/dashboard/links' },
    ],
  },
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    'Короткие ссылки': true,
  });

  const toggleSection = (label: string) => {
    setOpenSections((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const isActive = (path?: string) => {
    if (!path) return false;
    if (path === '/dashboard/campaigns' && location.pathname === '/dashboard')
      return true;
    if (path === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  return (
    <Box className="sidebar">
      {/* Logo */}
      <Flex className="sidebar__logo-wrapper">
        <Image
          src={logoImage}
          alt="OmniNotice"
          className="sidebar__logo"
          onClick={() => navigate('/dashboard')}
        />
      </Flex>

      {/* Create Button */}
      <Box className="sidebar__create-btn-wrapper">
        <Button
          className="sidebar__create-btn"
          leftIcon={<Text className="sidebar__create-btn-icon">+</Text>}
        >
          Создать рассылку
        </Button>
      </Box>

      {/* Navigation */}
      <VStack className="sidebar__nav" spacing={0} align="stretch">
        {navItems.map((item) => {
          const itemActive = isActive(item.path);
          return (
            <Box key={item.label}>
              <Flex
                className={`sidebar__nav-item ${
                  itemActive ? 'sidebar__nav-item--active' : ''
                } ${item.disabled ? 'sidebar__nav-item--disabled' : ''}`}
                onClick={() => {
                  if (item.disabled) return;
                  if (item.children) {
                    toggleSection(item.label);
                  } else if (item.path) {
                    navigate(item.path);
                  }
                }}
              >
                <Flex align="center" gap="10px">
                  <Text
                    className={`sidebar__nav-icon ${
                      item.disabled ? 'sidebar__nav-icon--disabled' : ''
                    }`}
                  >
                    {item.icon}
                  </Text>
                  <Text>{item.label}</Text>
                </Flex>
                {item.children && !item.disabled && (
                  <Icon
                    className="sidebar__chevron"
                    as={
                      openSections[item.label] ? ChevronUpIcon : ChevronDownIcon
                    }
                    boxSize={4}
                  />
                )}
              </Flex>

              {/* Children */}
              {item.children && !item.disabled && (
                <Collapse in={openSections[item.label]}>
                  <VStack
                    className="sidebar__subnav"
                    spacing={0}
                    align="stretch"
                  >
                    {item.children.map((child) => {
                      const childActive = isActive(child.path);
                      return (
                        <Flex
                          key={child.path}
                          className={`sidebar__subnav-item ${
                            childActive ? 'sidebar__subnav-item--active' : ''
                          }`}
                          onClick={() => navigate(child.path)}
                        >
                          {child.label}
                        </Flex>
                      );
                    })}
                  </VStack>
                </Collapse>
              )}
            </Box>
          );
        })}
      </VStack>
    </Box>
  );
}
