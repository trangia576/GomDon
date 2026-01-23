
import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  targetTimeStr: string; // Format "HH:mm"
  isTomorrow?: boolean;  // New prop to handle next day countdown
  onExpire?: () => void;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({ targetTimeStr, isTomorrow = false, onExpire }) => {
  const [timeLeft, setTimeLeft] = useState('');
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date();
      const [hours, minutes] = targetTimeStr.split(':').map(Number);
      
      const target = new Date();
      target.setHours(hours, minutes, 0, 0);

      // If isTomorrow is true, add 24 hours to target
      if (isTomorrow) {
        target.setDate(target.getDate() + 1);
      }

      const diff = target.getTime() - now.getTime();

      if (diff <= 0) {
        // Only expire if it was meant for today and passed. 
        // If it was "tomorrow" (should rarely happen with this logic unless passed 24h), handle appropriately.
        setTimeLeft('00:00:00');
        setIsExpired(true);
        if (onExpire) onExpire();
        return;
      }

      const h = Math.floor((diff / (1000 * 60 * 60))); // Allow > 24h if needed, but usually < 24h
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);

      setTimeLeft(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [targetTimeStr, isTomorrow]);

  if (isExpired) {
      return <div className="text-[10px] font-bold text-gray-400 bg-gray-100 px-1 py-0.5 rounded text-center mt-1">Đã đóng</div>
  }

  return (
    <div className={`rounded px-1 py-1 border mt-1 flex items-center justify-center gap-1 ${isTomorrow ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
       <Clock size={10} className="animate-pulse shrink-0"/>
       <span className="font-mono font-bold text-xs leading-none pt-0.5">{timeLeft}</span>
    </div>
  );
};
