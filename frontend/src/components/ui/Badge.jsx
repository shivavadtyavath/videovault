// Status badge — colour-coded by classification or processing status
const colours = {
  safe: 'bg-green-900 text-green-300 border border-green-700',
  flagged: 'bg-red-900 text-red-300 border border-red-700',
  pending: 'bg-yellow-900 text-yellow-300 border border-yellow-700',
  completed: 'bg-green-900 text-green-300 border border-green-700',
  processing: 'bg-blue-900 text-blue-300 border border-blue-700',
  analysing: 'bg-purple-900 text-purple-300 border border-purple-700',
  uploading: 'bg-gray-700 text-gray-300 border border-gray-600',
  failed: 'bg-red-900 text-red-300 border border-red-700',
};

const Badge = ({ label, type }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colours[type] || colours.pending}`}>
    {label}
  </span>
);

export default Badge;
