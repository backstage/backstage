import{j as t}from"./iframe-JKEAQgqv.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-C6nWTXKc.js";import{w as l}from"./appWrappers-CnHzVnNt.js";import{H as a}from"./Header-KFQsxpbw.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-BelhZnLg.js";import"./Grid-eroz3ZRH.js";import"./Link-BvzeDwvO.js";import"./index-BSks-Xvp.js";import"./lodash-BWjfBRkZ.js";import"./useApp-DaM75zxO.js";import"./index-H8_hJWT6.js";import"./useAnalytics-wh69FjkP.js";import"./makeStyles-3tSbU9PW.js";import"./WebStorage-CVvqIEkK.js";import"./useAsync-IH2Q9Wyg.js";import"./useMountedState-CKk2oh65.js";import"./componentData-NEK_a3Kw.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Dba6hIat.js";import"./useIsomorphicLayoutEffect-DhPEKLrk.js";import"./openLink-BHuhiuNo.js";import"./BUIProvider-Bx2LSctB.js";import"./Helmet-B7Hnp5bu.js";import"./Box-kIVDYx5b.js";import"./styled-Nawc0AZJ.js";import"./Breadcrumbs-DDXlXA-e.js";import"./index-B9sM2jn7.js";import"./Popover-Db6eZhtm.js";import"./Modal-Do4CULTd.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-B-5HP0lr.js";import"./List-BQjDPMLi.js";import"./ListContext-B6fiiOO4.js";import"./ListItem-CuhhgBaR.js";import"./Page-BTgjO6Yc.js";import"./useMediaQuery-CAyRyORq.js";import"./Tooltip-ezu6pN5i.js";import"./Popper-Bim5dT3i.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  };
  return <Header title="Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...e.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  };
  return <Header title="24hr Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...r.parameters?.docs?.source}}};const Q=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,Q as __namedExportsOrder,M as default};
