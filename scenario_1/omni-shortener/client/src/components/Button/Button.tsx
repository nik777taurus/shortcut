import { ButtonProps } from '../../utils/types';
import './Button.css';

function Button({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  type = 'button',
  onClick,
  className = '',
  ...props
}: ButtonProps): JSX.Element {
  const sizeClass = `btn-${size}`;
  const variantClass = `btn-${variant}`;

  return (
    <button
      type={type}
      className={`btn ${sizeClass} ${variantClass} ${className}`}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
