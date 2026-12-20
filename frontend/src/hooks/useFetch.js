import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

export function useFetch(url, params = null) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState('');

  const paramsKey = params ? JSON.stringify(params) : '';

  const refetch = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    setError('');
    try {
      const parsedParams = paramsKey ? JSON.parse(paramsKey) : undefined;
      const response = await api.get(url, { params: parsedParams });
      setData(response.data.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load data right now.');
    } finally {
      setLoading(false);
    }
  }, [url, paramsKey]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, loading, error, refetch, setData };
}