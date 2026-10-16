import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Link,
  Text,
  VStack,
  IconButton,
  Image,
} from '@chakra-ui/react';
import {
  ArrowBackIcon,
  EmailIcon,
  ViewIcon,
  ViewOffIcon,
} from '@chakra-ui/icons';
import logoImage from '../../assets/logo.svg';
import { useAuth } from '../../contexts/AuthContext';
import './AuthPage.scss';

function AuthPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Условная авторизация — любые логин/пароль считаются верными
    if (email && password) {
      login(email, password);
      navigate('/dashboard/campaigns');
    }
  };

  return (
    <Box className="auth-page">
      {/* Кнопка «← К созданию рассылки» — просто надпись */}
      <Flex className="auth-page__back-btn" onClick={() => navigate('/')}>
        <ArrowBackIcon boxSize={5} />
        <Text>К созданию рассылки</Text>
      </Flex>

      {/* Центральный контент */}
      <Flex className="auth-page__content">
        {/* Логотип */}
        <Image src={logoImage} alt="OmniNotice" className="auth-page__logo" />

        {/* Карточка формы */}
        <Box className="auth-page__card">
          <form onSubmit={handleLogin}>
            <VStack spacing="20px" align="stretch">
              {/* Email */}
              <FormControl>
                <InputGroup size="lg">
                  <InputLeftElement pointerEvents="none" h="full">
                    <Icon
                      as={EmailIcon}
                      color="var(--text-placeholder)"
                      boxSize={5}
                    />
                  </InputLeftElement>
                  <Input
                    className="auth-page__input"
                    type="email"
                    placeholder="example@omninotice"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </InputGroup>
              </FormControl>

              {/* Пароль */}
              <FormControl>
                <FormLabel className="auth-page__label">Пароль</FormLabel>
                <InputGroup size="lg">
                  <Input
                    className="auth-page__input"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="введите пароль"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <InputRightElement h="full">
                    <IconButton
                      aria-label={
                        showPassword ? 'Скрыть пароль' : 'Показать пароль'
                      }
                      icon={showPassword ? <ViewOffIcon /> : <ViewIcon />}
                      variant="ghost"
                      color="var(--text-placeholder)"
                      _hover={{ color: 'var(--primary)', bg: 'transparent' }}
                      onClick={() => setShowPassword(!showPassword)}
                      size="sm"
                    />
                  </InputRightElement>
                </InputGroup>
              </FormControl>

              {/* Кнопка Войти */}
              <Button type="submit" className="auth-page__submit-btn">
                Войти
              </Button>

              {/* Ссылка «Нет аккаунта? Зарегистрируйтесь» */}
              <Text className="auth-page__register-text">
                Нет аккаунта?{' '}
                <Link className="auth-page__link">Зарегистрируйтесь</Link>
              </Text>
            </VStack>
          </form>
        </Box>

        {/* Ссылка «Не помню пароль» */}
        <Link className="auth-page__forgot-link">Не помню пароль</Link>
      </Flex>
    </Box>
  );
}

export default AuthPage;
