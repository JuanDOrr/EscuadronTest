interface Props {
  label: string;
  variant?: 'orange' | 'blue' | 'gray';
  onClick?: () => void;
  fullWidth?: boolean;
}

export const CustomButton = ({ label, variant = 'orange', onClick, fullWidth }: Props) => {
  const bgColor = variant === 'orange' ? 'var(--naranja-primario)' : 
                  variant === 'blue' ? 'var(--azul-oscuro)' : '#CED4DA';
  
  return (
    <button onClick={onClick} style={{
      backgroundColor: bgColor,
      color: variant === 'gray' ? '#333' : 'white',
      border: 'none',
      padding: '12px 24px',
      borderRadius: '10px',
      fontWeight: 'bold',
      cursor: 'pointer',
      width: fullWidth ? '100%' : 'auto',
      marginBottom: '10px',
      fontSize: '14px'
    }}>
      {label}
    </button>
  );
};