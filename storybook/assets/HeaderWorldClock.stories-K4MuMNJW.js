import{j as t}from"./iframe-CTv_ThWl.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-C7qnLutY.js";import{w as l}from"./appWrappers-DMaeGdkE.js";import{H as a}from"./Header-DDRhBGat.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-CuBssMvV.js";import"./Grid-BDADJcHC.js";import"./Link-DPoQWp8b.js";import"./index-Dh_ZEezr.js";import"./lodash-C9IH0Co_.js";import"./useApp-CbsNAgy-.js";import"./index-DeQzmwkl.js";import"./useAnalytics-DamcfwoQ.js";import"./makeStyles-DzG88Ucq.js";import"./WebStorage-BdlO-KSp.js";import"./useAsync-CNuI32Re.js";import"./useMountedState-Dvq4kyu9.js";import"./componentData-Bdo7AR7o.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-Bx4bEZqk.js";import"./useIsomorphicLayoutEffect-BbcbqWKt.js";import"./BUIProvider-DhPMx5Vu.js";import"./Helmet-BQFBCWQK.js";import"./Box-BEmMSWtu.js";import"./styled-DIqKfoe5.js";import"./Breadcrumbs-fEsM7VdH.js";import"./index-B9sM2jn7.js";import"./Popover-CB42Farw.js";import"./Modal-C-fqDmYg.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-B31EIPGw.js";import"./List-BmlWNRA2.js";import"./ListContext-Sjyifkji.js";import"./ListItem-iTqZV_Bz.js";import"./Page-ifEnnNRu.js";import"./useMediaQuery-CMXQOu7V.js";import"./Tooltip-CBaTw1W3.js";import"./Popper-BmTpqIY7.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
