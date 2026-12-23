import{j as t}from"./iframe-Czp0IO4u.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BDYsjZKf.js";import{w as l}from"./appWrappers-BNTOcZOS.js";import{H as a}from"./Header-BZ2Mn7jx.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-BlknMVBf.js";import"./Grid-Bnrb_rn-.js";import"./Link-C6jV1BTy.js";import"./index-D7odr354.js";import"./lodash-BIiJb8PW.js";import"./useApp-CADgf7Cd.js";import"./index-7g8LZ60G.js";import"./useAnalytics-DCH-TnqQ.js";import"./makeStyles-j7OK5hhA.js";import"./WebStorage-DXaxnyh-.js";import"./useAsync-z29NGeHy.js";import"./useMountedState-DBPI4aRi.js";import"./componentData-CYncwuPR.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Dm32LfCN.js";import"./useIsomorphicLayoutEffect-CT61sATQ.js";import"./openLink-Tes_WLqJ.js";import"./BUIProvider-CdJWhd0s.js";import"./Helmet-iIv6dmC-.js";import"./Box-CNFftkIK.js";import"./styled-DvpQmEJf.js";import"./Breadcrumbs-Cks-h8Pm.js";import"./index-B9sM2jn7.js";import"./Popover-v2VfvxqE.js";import"./Modal-CEFlmgsj.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-B6OxfFsW.js";import"./List-CfYa4neU.js";import"./ListContext-BDGk_PGl.js";import"./ListItem-CnJplLoU.js";import"./Page-Bhl_ScuP.js";import"./useMediaQuery-Bt_oFpxm.js";import"./Tooltip-e3FkLGjw.js";import"./Popper-3knIXjsu.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
