import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { DeliverySlot } from '../types';

interface SavingsChartProps {
  selectedSlot: DeliverySlot;
}

export const SavingsChart: React.FC<SavingsChartProps> = ({ selectedSlot }) => {
  const data = [
    { name: 'Ship Riêng', cost: selectedSlot.baseShipping, color: '#9ca3af' }, // gray-400
    { name: 'Gom Đơn', cost: selectedSlot.discountedShipping, color: '#ee4d2d' }, // primary
  ];

  return (
    <div className="w-full h-48 bg-orange-50 rounded-lg p-4 border border-orange-100">
      <h4 className="text-sm font-semibold text-gray-700 mb-2 text-center">So sánh phí ship</h4>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
          <XAxis type="number" hide />
          <YAxis dataKey="name" type="category" width={70} tick={{fontSize: 12}} interval={0} />
          <Tooltip 
            formatter={(value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)}
            cursor={{fill: 'transparent'}}
          />
          <Bar dataKey="cost" radius={[0, 4, 4, 0]} barSize={30}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
            <LabelList dataKey="cost" position="right" formatter={(val: number) => `${val/1000}k`} style={{fontSize: 12, fill: '#666'}} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="text-xs text-center text-primary mt-1 font-medium">
        Bạn tiết kiệm được {new Intl.NumberFormat('vi-VN').format(selectedSlot.baseShipping - selectedSlot.discountedShipping)}đ!
      </p>
    </div>
  );
};