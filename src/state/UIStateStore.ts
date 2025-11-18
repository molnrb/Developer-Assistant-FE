import { create } from 'zustand'

type UIState = {
  isSettingsOpen: boolean,
};

type UIStateActions = {
  setIsSettingsOpen: (open: boolean) => void
}

type UIStateStore = UIState & UIStateActions;

const useUIStateStore = create<UIStateStore>((set) => ({
  isSettingsOpen: false,

  setIsSettingsOpen: (open) => {
    set({ isSettingsOpen: open })
  },
}))

export default useUIStateStore