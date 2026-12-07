import { createContext, useContext } from 'react';

// 讓任何元件都能開啟明細彈跳視窗：openRecord / openCategory / openRange
export const DetailContext = createContext({ openRecord() {}, openCategory() {}, openRange() {} });
export const useDetail = () => useContext(DetailContext);
