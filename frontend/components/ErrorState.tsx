interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

/** Shared error block with an optional retry. */
export default function ErrorState({ message = 'Something went wrong.', onRetry }: ErrorStateProps) {
  return (
    <div className="text-center py-12">
      <p className="text-red-600 mb-4">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-primary">
          Try again
        </button>
      )}
    </div>
  );
}
