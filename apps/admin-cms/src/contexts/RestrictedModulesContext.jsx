import { createContext, useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

const RestrictedModulesContext = createContext({ canAccessRestrictedModules: false });

const hasMasterRole = (right) => {
  const role = String(right || '').trim().split('@').pop();
  return role?.toLowerCase() === 'master';
};

export function RestrictedModulesProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const canAccessRestrictedModules = Boolean(isAuthenticated && hasMasterRole(user?.right));

  return (
    <RestrictedModulesContext.Provider value={{ canAccessRestrictedModules }}>
      {children}
    </RestrictedModulesContext.Provider>
  );
}

export function useRestrictedModules() {
  return useContext(RestrictedModulesContext);
}

export function MasterRoleRoute({ children }) {
  const { canAccessRestrictedModules } = useRestrictedModules();
  return canAccessRestrictedModules ? children : <Navigate to="/dashboard" replace />;
}
