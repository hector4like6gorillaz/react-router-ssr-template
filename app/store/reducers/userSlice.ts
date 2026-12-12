import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { IUserInfo } from '~/interfaces/user.interface'

export interface UserInitState {
  userInfo: IUserInfo | null
  isAuthenticated: boolean
}

export const initialUserState: UserInitState = {
  userInfo: null,
  isAuthenticated: false,
}

export const userSlice = createSlice({
  name: 'user',
  initialState: initialUserState,
  reducers: {
    // Se sincroniza desde el loader raíz; no guarda tokens.
    setUserInfo: (state, action: PayloadAction<IUserInfo | null>) => {
      state.userInfo = action.payload
      state.isAuthenticated = action.payload !== null
    },
  },
})

export const { setUserInfo } = userSlice.actions

export default userSlice.reducer
