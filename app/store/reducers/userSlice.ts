import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { IUserInfo } from '~/features/splash/splash.interfaces'

export interface UserInitState {
  userInfo: IUserInfo | null
  isAutenticated: boolean
}

export const initialUserState: UserInitState = {
  userInfo: null,
  isAutenticated: false,
}

export const userSlice = createSlice({
  name: 'user',
  initialState: initialUserState,
  reducers: {
    // Se sincroniza desde el loader raíz; no guarda tokens.
    setUserInfo: (state, action: PayloadAction<IUserInfo | null>) => {
      state.userInfo = action.payload
      state.isAutenticated = action.payload !== null
    },
  },
})

export const { setUserInfo } = userSlice.actions

export default userSlice.reducer
