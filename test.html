  useEffect(() => {
    const getConnection = (): NetworkInformation | null => {
      const nav = navigator as NavigatorNetwork;
      return nav.connection || nav.mozConnection || nav.webkitConnection || null;
    };

    const isPoor = (connection: NetworkInformation | null): boolean => {
      if (!connection) return false;
      return ['slow-2g', '2g'].includes(connection.effectiveType) || connection.downlink < 1;
    };

    const updateNetworkStatus = () => {
      const online = navigator.onLine;
      const connection = getConnection();
      const poor = online && isPoor(connection);

      setIsOnline(online);
      setIsPoorNetwork(poor);

      const currentStatus = !online ? 'offline' : poor ? 'poor' : 'online';
      if (currentStatus !== prevNetworkStatus.current) {
        if (currentStatus === 'offline') {
          setToast({ message: 'You are currently offline, please check your internet connection.', type: 'info' });
        } else if (currentStatus === 'poor') {
          setToast({ message: 'Your network is poor right now.', type: 'info' });
        } else if (currentStatus === 'online') {
          setToast({ message: 'You are back online!', type: 'info' });
        }
        prevNetworkStatus.current = currentStatus;
      }
    };

    updateNetworkStatus();
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);
    const connection = getConnection();
    if (connection) {
      connection.addEventListener('change', updateNetworkStatus);
    }
  
    return () => {
      window.removeEventListener('online', updateNetworkStatus);
      window.removeEventListener('offline', updateNetworkStatus);
      if (connection) {
        connection.removeEventListener('change', updateNetworkStatus);
      }
    };
  }, [setToast]);