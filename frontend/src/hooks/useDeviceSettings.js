import { useSyncExternalStore } from 'react'
import {
  getDeviceSettings,
  subscribeDeviceSettings,
} from '../utils/deviceSettings.js'

// Som e impressora deste aparelho.
export const useDeviceSettings = () =>
  useSyncExternalStore(subscribeDeviceSettings, getDeviceSettings)
