import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export function useActiveProperty() {
  const [propertyId, setPropertyId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);

      const { data } = await supabase
        .from('properties')
        .select('id')
        .eq('owner_id', user.id)
        .limit(1)
        .maybeSingle();

      if (data?.id) setPropertyId(data.id);
    })();
  }, []);

  return { propertyId, userId };
}
