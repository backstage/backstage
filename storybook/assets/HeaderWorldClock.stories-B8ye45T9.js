import{j as t}from"./iframe-CUQXiXDc.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BveKUKvO.js";import{w as l}from"./appWrappers-DxO5Ydaz.js";import{H as a}from"./Header-SNyu_eju.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-CBmYATUU.js";import"./Grid-BL08bLsa.js";import"./Link-SXGAPr8E.js";import"./index-Dd4fi1Fq.js";import"./lodash-Bn1EaT8e.js";import"./useApp-mriwd8b_.js";import"./index-YXgyibvs.js";import"./useAnalytics-ChrshhQP.js";import"./makeStyles-BVTMiyqn.js";import"./WebStorage-DHVC_DHw.js";import"./useAsync-Cnly1sTs.js";import"./useMountedState-LdPVfDio.js";import"./componentData-B98iYT6M.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-Bxk1vnLJ.js";import"./useIsomorphicLayoutEffect-B_ffcNJb.js";import"./BUIProvider-DMlbhjXl.js";import"./Helmet-Dd7WWt6c.js";import"./Box-DDPyNlSW.js";import"./styled-CSoFuhvN.js";import"./Breadcrumbs-D2VzdV0A.js";import"./index-B9sM2jn7.js";import"./Popover-C--j1rGy.js";import"./Modal-DK1Zzw_z.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-l5ir4W_E.js";import"./List-BeLcPIeo.js";import"./ListContext-B47Zb2D9.js";import"./ListItem-FIp0NzeX.js";import"./Page-DwlNem28.js";import"./useMediaQuery-BfCHrbSX.js";import"./Tooltip-DoatGG3G.js";import"./Popper-BHTlloAb.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
