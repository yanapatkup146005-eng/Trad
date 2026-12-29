
interface StatCardProps {
  title: string;
  value: string;
  description: string;
  positive?: boolean;
}

function StatCard({
  title,
  value,
  description,
  positive = true,
}: StatCardProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">

      <p className="text-sm text-slate-400">
        {title}
      </p>

      <h2 className="text-2xl font-bold text-white mt-3">
        {value}
      </h2>

      <p
        className={`text-sm mt-2 ${
          positive ? "text-green-400" : "text-red-400"
        }`}
      >
        {description}
      </p>

    </div>
  );
}

export default StatCard;
