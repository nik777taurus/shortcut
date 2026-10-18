import { Outlet } from 'react-router-dom';
import { Box, Flex } from '@chakra-ui/react';
import Sidebar from '../../components/Sidebar/Sidebar';

export default function DashboardLayout() {
  return (
    <Flex minH="100vh" fontFamily="'Inter', sans-serif">
      <Sidebar />
      <Box
        flex={1}
        bg="var(--bg)"
        minH="100vh"
        display="flex"
        flexDirection="column"
      >
        <Outlet />
      </Box>
    </Flex>
  );
}
