import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getTabMetadata } from '../utils/menuUtils';

const TabContext = createContext();

const HISTORY_KEY = 'cms_tab_history';
const MAX_HISTORY = 20;

export const TabProvider = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Drawer components live inside preserved tab trees. Close any open drawer
  // before navigation so its portal cannot cover the destination page.
  const closeOpenDrawers = useCallback(() => {
    if (typeof document === 'undefined') return;

    document
      .querySelectorAll('.ant-drawer-open .ant-drawer-close')
      .forEach((closeButton) => closeButton.click());
  }, []);

  // Initialize tabs state: default is always dashboard
  const [tabs, setTabs] = useState([
    {
      key: '/dashboard',
      path: '/dashboard',
      label: 'Dashboard',
      iconName: 'LayoutDashboard',
      isClosable: false
    }
  ]);
  
  const [activeTabKey, setActiveTabKey] = useState('/dashboard');
  const [history, setHistory] = useState([]);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem(HISTORY_KEY);
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
      }
    } catch (e) {
      console.error('Failed to load tab history from localStorage:', e);
    }
  }, []);

  // Save history to localStorage whenever it changes
  const saveHistory = (newHistory) => {
    setHistory(newHistory);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
    } catch (e) {
      console.error('Failed to save tab history to localStorage:', e);
    }
  };

  // Add to history list (max 20 items, most recent first)
  const addToHistory = (tab) => {
    if (tab.path === '/dashboard') return; // Don't history dashboard

    const historyItem = {
      path: tab.path,
      label: tab.label,
      iconName: tab.iconName,
      timestamp: Date.now()
    };

    // Filter out duplicate paths to move this one to the top
    const filtered = history.filter(item => item.path !== tab.path);
    const updated = [historyItem, ...filtered].slice(0, MAX_HISTORY);
    saveHistory(updated);
  };

  // Sync tab active key with actual address bar when URL is direct-loaded/changed
  useEffect(() => {
    const path = location.pathname + location.search;
    if (path === '/') return; // Default route redirects to dashboard

    closeOpenDrawers();

    // Add tab if not already present in the active tabs
    const existingTab = tabs.find(tab => tab.key === path);
    if (!existingTab) {
      const meta = getTabMetadata(location.pathname);
      const newTab = {
        key: path,
        path: path,
        label: meta.label,
        iconName: meta.iconName,
        isClosable: meta.isClosable
      };
      setTabs(prevTabs => {
        if (prevTabs.some(t => t.key === newTab.key)) return prevTabs;
        return [...prevTabs, newTab];
      });
    }
    setActiveTabKey(path);
  }, [location, closeOpenDrawers]);

  // Navigate function wrapper
  const selectTab = (key) => {
    closeOpenDrawers();
    setActiveTabKey(key);
    navigate(key);
  };

  // Add tab action
  const addTab = (path, customLabel = null, state = null) => {
    closeOpenDrawers();
    const meta = getTabMetadata(path.split('?')[0]);
    const label = customLabel || meta.label;

    const newTab = {
      key: path,
      path: path,
      label,
      iconName: meta.iconName,
      isClosable: meta.isClosable,
      state
    };

    setTabs(prevTabs => {
      const exists = prevTabs.some(t => t.key === path);
      if (exists) {
        return prevTabs.map((tab) => tab.key === path
          ? { ...tab, refreshKey: Date.now() }
          : tab);
      }
      return [...prevTabs, newTab];
    });

    setActiveTabKey(path);
    navigate(path, { state });
  };

  // Close tab action
  const closeTab = (tabKey) => {
    closeOpenDrawers();
    const tabToClose = tabs.find(t => t.key === tabKey);
    if (!tabToClose || !tabToClose.isClosable) return;

    // Save to history before closing
    addToHistory(tabToClose);

    const activeIndex = tabs.findIndex(t => t.key === tabKey);
    const newTabs = tabs.filter(t => t.key !== tabKey);
    setTabs(newTabs);

    // If closing active tab, focus on another tab
    if (activeTabKey === tabKey) {
      const newActiveKey = newTabs[activeIndex - 1]?.key || newTabs[0]?.key || '/dashboard';
      setActiveTabKey(newActiveKey);
      navigate(newActiveKey);
    }
  };

  // Close all tabs except Dashboard
  const closeAll = () => {
    closeOpenDrawers();
    // Add current closable tabs to history
    tabs.forEach(tab => {
      if (tab.isClosable) {
        addToHistory(tab);
      }
    });

    const dashboardTab = tabs.find(t => t.key === '/dashboard') || {
      key: '/dashboard',
      path: '/dashboard',
      label: 'Dashboard',
      iconName: 'LayoutDashboard',
      isClosable: false
    };

    setTabs([dashboardTab]);
    setActiveTabKey('/dashboard');
    navigate('/dashboard');
  };

  // Close other tabs
  const closeOthers = (tabKey) => {
    closeOpenDrawers();
    // Add other closed tabs to history
    tabs.forEach(tab => {
      if (tab.key !== tabKey && tab.isClosable) {
        addToHistory(tab);
      }
    });

    const dashboardTab = tabs.find(t => t.key === '/dashboard');
    const keepTab = tabs.find(t => t.key === tabKey);

    const newTabs = [dashboardTab, keepTab].filter(Boolean);
    // Remove duplicates if dashboard is keepTab
    const uniqueTabs = Array.from(new Set(newTabs.map(t => t.key))).map(k => newTabs.find(t => t.key === k));

    setTabs(uniqueTabs);
    setActiveTabKey(tabKey);
    navigate(tabKey);
  };

  // Restore tabs from history in bulk
  const restoreTabs = (paths) => {
    const tabsToRestore = [];
    
    paths.forEach(path => {
      // Find metadata
      const meta = getTabMetadata(path.split('?')[0]);
      // Remove from history list
      const historyItem = history.find(h => h.path === path);
      
      tabsToRestore.push({
        key: path,
        path: path,
        label: historyItem?.label || meta.label,
        iconName: historyItem?.iconName || meta.iconName,
        isClosable: meta.isClosable
      });
    });

    setTabs(prevTabs => {
      const filteredNew = tabsToRestore.filter(t => !prevTabs.some(existing => existing.key === t.key));
      return [...prevTabs, ...filteredNew];
    });

    // Remove restored paths from history state
    const updatedHistory = history.filter(item => !paths.includes(item.path));
    saveHistory(updatedHistory);

    // Focus on the first restored tab if any
    if (tabsToRestore.length > 0) {
      const targetPath = tabsToRestore[0].key;
      setActiveTabKey(targetPath);
      navigate(targetPath);
    }
  };

  // Clear history list
  const clearHistory = () => {
    saveHistory([]);
  };

  // Inside-tab navigation updater
  const updateTabPath = (oldKey, newPath) => {
    setTabs(prevTabs => {
      return prevTabs.map(tab => {
        if (tab.key === oldKey) {
          const meta = getTabMetadata(newPath.split('?')[0]);
          return {
            ...tab,
            key: newPath,
            path: newPath,
            label: meta.label,
            iconName: meta.iconName
          };
        }
        return tab;
      });
    });
    setActiveTabKey(newPath);
  };



  return (
    <TabContext.Provider value={{
      tabs,
      activeTabKey,
      history,
      addTab,
      closeTab,
      closeAll,
      closeOthers,
      restoreTabs,
    clearHistory,
    closeOpenDrawers,
      selectTab,
      updateTabPath
    }}>
      {children}
    </TabContext.Provider>
  );
};

export const useTabs = () => {
  const context = useContext(TabContext);
  if (!context) {
    throw new Error('useTabs must be used within a TabProvider');
  }
  return context;
};
