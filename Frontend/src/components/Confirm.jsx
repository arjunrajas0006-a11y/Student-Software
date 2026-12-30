import { createContext, useCallback, useContext, useState } from 'react';
import Modal from './Modal.jsx';

const ConfirmContext = createContext(null);

/** const confirm = useConfirm(); if (!await confirm({ title, text, action, danger })) return; */
export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const confirm = useCallback((details) => new Promise((resolve) => { setRequest({ ...details, resolve }); }), []);
  const answer = (value) => { request.resolve(value); setRequest(null); };
  return <ConfirmContext.Provider value={confirm}>{children}
    {request && <Modal title={request.title} onClose={() => answer(false)}><div className="form confirm">
      <p>{request.text}</p>
      <div className="form-actions"><button type="button" className="button secondary" onClick={() => answer(false)}>Cancel</button>
        <button type="button" className={`button ${request.danger ? 'danger-fill' : 'primary'}`} onClick={() => answer(true)}>{request.action}</button></div>
    </div></Modal>}
  </ConfirmContext.Provider>;
}

export const useConfirm = () => useContext(ConfirmContext);
