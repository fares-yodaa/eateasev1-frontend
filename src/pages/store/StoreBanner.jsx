import { useAuth } from '../../context/AuthContext.jsx';

const MESSAGES = {
  pending:
    'Your store is waiting for EatEase approval. You can add products now; shoppers will see them once approved.',
  suspended:
    'Your store is suspended. Shoppers cannot plan with your products. Contact EatEase support.',
};

export default function StoreBanner() {
  const { store } = useAuth();

  if (!store || store.status === 'active') {
    return null;
  }

  const text = MESSAGES[store.status] || MESSAGES.suspended;

  return <div className="alert alert-warn">{text}</div>;
}