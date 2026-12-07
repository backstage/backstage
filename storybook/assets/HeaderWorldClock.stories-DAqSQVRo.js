import{j as t}from"./iframe-Dp8v_Dt_.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-8-P1dXmp.js";import{w as l}from"./appWrappers-wKXBCE-B.js";import{H as a}from"./Header-CfchTS9y.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-e0EUX7DU.js";import"./Grid-CAjlLqvr.js";import"./Link-bQWgthyj.js";import"./index-Dn4ovwjN.js";import"./lodash-DIFgYVFN.js";import"./useApp-DQPGeL76.js";import"./index-DAgBdbrS.js";import"./useAnalytics-BjCEFBxc.js";import"./makeStyles-CXuZlD6m.js";import"./WebStorage-Dii5Bov1.js";import"./useAsync-CiM3hwvq.js";import"./useMountedState-DZSlr5qA.js";import"./componentData-48RXj9em.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-xdSvApbi.js";import"./useIsomorphicLayoutEffect-DllhtSni.js";import"./BUIProvider-DnhFwrGv.js";import"./Helmet-D3YbK3F8.js";import"./Box-BZ4lie7I.js";import"./styled-BwLwkkbm.js";import"./Breadcrumbs-CB5epDwQ.js";import"./index-B9sM2jn7.js";import"./Popover-D4mf7e5w.js";import"./Modal-CarA9G94.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CzzNAfhq.js";import"./List-CGsnBXVO.js";import"./ListContext-CmrBQSJq.js";import"./ListItem-D4Ct_-TD.js";import"./Page-BtpTbMDS.js";import"./useMediaQuery-0au5Ckbs.js";import"./Tooltip-B4m1yNLD.js";import"./Popper-BioBesYl.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
}`,...r.parameters?.docs?.source}}};const M=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,M as __namedExportsOrder,L as default};
