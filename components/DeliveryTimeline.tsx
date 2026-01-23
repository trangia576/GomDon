import React from 'react';
import { Check, Truck, Package, MapPin, Clock } from 'lucide-react';
import { OrderStatusStep } from '../types';

interface DeliveryTimelineProps {
  steps: OrderStatusStep[];
}

export const DeliveryTimeline: React.FC<DeliveryTimelineProps> = ({ steps }) => {
  return (
    <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
      <h3 className="font-bold text-gray-800 mb-6 text-lg">Trạng thái đơn hàng</h3>
      <div className="relative pl-2">
        {/* Vertical Line */}
        <div className="absolute left-[15px] top-2 bottom-4 w-0.5 bg-gray-200"></div>

        {steps.map((step, index) => {
          let Icon = Check;
          if (step.title.includes('Giao')) Icon = Truck;
          if (step.title.includes('Hub')) Icon = Package;
          if (step.title.includes('Đến')) Icon = MapPin;

          return (
            <div key={index} className="relative flex gap-4 mb-8 last:mb-0 group">
              {/* Dot / Icon */}
              <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                step.completed || step.active 
                  ? 'bg-green-500 border-green-500 text-white' 
                  : 'bg-white border-gray-300 text-gray-300'
              }`}>
                {step.completed ? <Check size={14} /> : <Icon size={14} />}
              </div>

              {/* Content */}
              <div className={`flex-1 pt-1 ${step.completed || step.active ? 'opacity-100' : 'opacity-50'}`}>
                <div className="flex justify-between items-start">
                  <h4 className={`font-bold text-sm ${step.active ? 'text-green-600' : 'text-gray-800'}`}>
                    {step.title}
                  </h4>
                  <span className="text-xs text-gray-400 font-mono">{step.time}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">{step.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};