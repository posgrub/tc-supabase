import React from 'react';

type PinPadProps = {
  value: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  onClear?: () => void;
};

const PinPad: React.FC<PinPadProps> = ({ value, onChange, onSubmit, disabled, onClear }) => {
  const handleNum = (num: string) => {
    if (disabled) return;
    if (value.length < 6) onChange(value + num);
  };
  const handleClear = () => {
    if (disabled) return;
    onChange('');
    if (onClear) onClear();
  };
  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="mb-8 text-5xl tracking-widest min-h-[56px] flex items-center justify-center select-none" style={{ minHeight: 56 }}>
        {value.split('').map((_, i) => <span key={i} className="mx-3">•</span>)}
      </div>
      <div className="grid grid-cols-3 gap-6 mb-6">
        {[1,2,3,4,5,6,7,8,9].map(n => (
          <button
            key={n}
            className="w-[72px] h-[72px] rounded-2xl bg-gray-200 text-5xl font-bold shadow-lg select-none active:bg-blue-300 active:scale-95 disabled:opacity-50 m-2"
            onClick={() => handleNum(n.toString())}
            disabled={disabled}
            type="button"
            style={{ touchAction: 'manipulation', userSelect: 'none' }}
          >{n}</button>
        ))}
        <span></span>
        <button
          className="w-[72px] h-[72px] rounded-2xl bg-gray-200 text-5xl font-bold shadow-lg select-none active:bg-blue-300 active:scale-95 disabled:opacity-50 m-2"
          onClick={() => handleNum('0')}
          disabled={disabled}
          type="button"
          style={{ touchAction: 'manipulation', userSelect: 'none' }}
        >0</button>
        <span></span>
      </div>
      <div className="flex gap-10 mt-4">
        <button
          className="px-12 py-6 rounded-2xl bg-red-300 text-3xl font-bold shadow-lg select-none active:bg-red-400 active:scale-95 disabled:opacity-50 m-2"
          onClick={handleClear}
          disabled={disabled}
          type="button"
          style={{ touchAction: 'manipulation', userSelect: 'none' }}
        >Clear</button>
        <button
          className="px-12 py-6 rounded-2xl bg-green-500 text-3xl font-bold shadow-lg select-none active:bg-green-600 active:scale-95 disabled:opacity-50 m-2"
          onClick={onSubmit}
          disabled={disabled || value.length === 0}
          type="button"
          style={{ touchAction: 'manipulation', userSelect: 'none' }}
        >Submit</button>
      </div>
    </div>
  );
};

export default PinPad; 