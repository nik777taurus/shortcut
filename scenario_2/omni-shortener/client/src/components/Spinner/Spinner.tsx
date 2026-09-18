import './Spinner.css';

interface Props {
  size?: 'sm' | 'md' | 'lg';
  centered?: boolean;
}

function Spinner({ size = 'md', centered = false }: Props): JSX.Element {
  const spinner = <span className={`spinner spinner-${size}`} />;

  if (centered) {
    return <div className="spinner-centered">{spinner}</div>;
  }
  return spinner;
}

export default Spinner;