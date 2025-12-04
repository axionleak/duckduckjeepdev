// Duck Duck Jeep - Telegram Duck Component
// Based on the official Telegram duck mascot style

interface DuckProps {
  className?: string;
  size?: number;
  color?: string;
  secondaryColor?: string;
}

export function TelegramDuck({ 
  className = '', 
  size = 200,
  color = '#FFD93D',
  secondaryColor = '#FF9500'
}: DuckProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Body */}
      <ellipse
        cx="100"
        cy="120"
        rx="65"
        ry="55"
        fill={color}
      />
      
      {/* Body gradient overlay */}
      <ellipse
        cx="100"
        cy="125"
        rx="55"
        ry="45"
        fill={secondaryColor}
        opacity="0.3"
      />
      
      {/* Head */}
      <circle
        cx="100"
        cy="65"
        r="45"
        fill={color}
      />
      
      {/* Cheek highlight */}
      <ellipse
        cx="85"
        cy="75"
        rx="12"
        ry="8"
        fill="white"
        opacity="0.4"
      />
      
      {/* Left Eye */}
      <ellipse
        cx="82"
        cy="55"
        rx="10"
        ry="12"
        fill="white"
      />
      <ellipse
        cx="84"
        cy="57"
        rx="6"
        ry="7"
        fill="#1a1a1a"
      />
      <circle
        cx="86"
        cy="54"
        r="2"
        fill="white"
      />
      
      {/* Right Eye */}
      <ellipse
        cx="118"
        cy="55"
        rx="10"
        ry="12"
        fill="white"
      />
      <ellipse
        cx="120"
        cy="57"
        rx="6"
        ry="7"
        fill="#1a1a1a"
      />
      <circle
        cx="122"
        cy="54"
        r="2"
        fill="white"
      />
      
      {/* Beak */}
      <ellipse
        cx="100"
        cy="78"
        rx="18"
        ry="10"
        fill="#FF6B35"
      />
      <ellipse
        cx="100"
        cy="76"
        rx="16"
        ry="7"
        fill="#FF8C42"
      />
      
      {/* Beak line */}
      <path
        d="M 82 78 Q 100 82 118 78"
        stroke="#E55A1C"
        strokeWidth="2"
        fill="none"
      />
      
      {/* Left Wing */}
      <ellipse
        cx="45"
        cy="115"
        rx="20"
        ry="35"
        fill={color}
        transform="rotate(-15 45 115)"
      />
      <ellipse
        cx="45"
        cy="118"
        rx="15"
        ry="28"
        fill={secondaryColor}
        opacity="0.4"
        transform="rotate(-15 45 118)"
      />
      
      {/* Right Wing */}
      <ellipse
        cx="155"
        cy="115"
        rx="20"
        ry="35"
        fill={color}
        transform="rotate(15 155 115)"
      />
      <ellipse
        cx="155"
        cy="118"
        rx="15"
        ry="28"
        fill={secondaryColor}
        opacity="0.4"
        transform="rotate(15 155 118)"
      />
      
      {/* Tail feathers */}
      <ellipse
        cx="160"
        cy="150"
        rx="12"
        ry="20"
        fill={color}
        transform="rotate(30 160 150)"
      />
      <ellipse
        cx="165"
        cy="145"
        rx="10"
        ry="18"
        fill={color}
        transform="rotate(45 165 145)"
      />
      
      {/* Feet */}
      <ellipse
        cx="80"
        cy="175"
        rx="18"
        ry="8"
        fill="#FF6B35"
      />
      <ellipse
        cx="120"
        cy="175"
        rx="18"
        ry="8"
        fill="#FF6B35"
      />
      
      {/* Feet details */}
      <path
        d="M 65 175 L 55 180 M 75 177 L 65 185 M 85 178 L 80 188"
        stroke="#E55A1C"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M 135 175 L 145 180 M 125 177 L 135 185 M 115 178 L 120 188"
        stroke="#E55A1C"
        strokeWidth="3"
        strokeLinecap="round"
      />
      
      {/* Top head feather/tuft */}
      <ellipse
        cx="100"
        cy="22"
        rx="8"
        ry="12"
        fill={color}
      />
      <ellipse
        cx="92"
        cy="25"
        rx="6"
        ry="10"
        fill={color}
        transform="rotate(-15 92 25)"
      />
      <ellipse
        cx="108"
        cy="25"
        rx="6"
        ry="10"
        fill={color}
        transform="rotate(15 108 25)"
      />
    </svg>
  );
}

// Animated version for tap area
export function AnimatedTelegramDuck({ 
  className = '', 
  size = 200,
  isPressed = false
}: DuckProps & { isPressed?: boolean }) {
  return (
    <div 
      className={`transition-transform duration-100 ${isPressed ? 'scale-95' : 'scale-100'} ${className}`}
      style={{ width: size, height: size }}
    >
      <TelegramDuck size={size} />
    </div>
  );
}

export default TelegramDuck;
