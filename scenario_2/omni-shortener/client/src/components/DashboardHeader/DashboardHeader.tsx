import { useNavigate } from 'react-router-dom';
import {
  Flex,
  Text,
  Avatar,
  Button,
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

export default function DashboardHeader({ breadcrumbs }: DashboardHeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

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

      {/* User Info */}
      <HStack spacing="16px">
        <HStack spacing="10px">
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
        </HStack>
        <Button
          variant="outline"
          size="sm"
          fontSize="13px"
          color="#3b6ea0"
          borderColor="#a6c2de"
          borderRadius="8px"
          fontWeight={500}
          _hover={{ bg: '#f0f5fa' }}
          onClick={handleLogout}
          rightIcon={<Text>→</Text>}
        >
          Выйти
        </Button>
      </HStack>
    </Flex>
  );
}
