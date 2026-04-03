// Animated progress bar with percentage label
const ProgressBar = ({ progress = 0, label = '' }) => (
  <div className="w-full">
    {label && <p className="text-xs text-gray-400 mb-1">{label}</p>}
    <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
      <div
        className="h-2.5 rounded-full bg-gradient-to-r from-brand-500 to-purple-500 transition-all duration-500 ease-out"
        style={{ width: `${Math.min(progress, 100)}%` }}
      />
    </div>
    <p className="text-right text-xs text-gray-400 mt-1">{progress}%</p>
  </div>
);

export default ProgressBar;
