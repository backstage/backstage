import{j as e}from"./iframe-CTv_ThWl.js";import{H as o}from"./Header-DDRhBGat.js";import{P as p}from"./Page-oqOTNcXl.js";import{H as r}from"./HeaderLabel-CuBssMvV.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-BQFBCWQK.js";import"./Box-BEmMSWtu.js";import"./styled-DIqKfoe5.js";import"./Grid-BDADJcHC.js";import"./makeStyles-DzG88Ucq.js";import"./Breadcrumbs-fEsM7VdH.js";import"./index-B9sM2jn7.js";import"./Popover-CB42Farw.js";import"./Modal-C-fqDmYg.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-B31EIPGw.js";import"./List-BmlWNRA2.js";import"./ListContext-Sjyifkji.js";import"./ListItem-iTqZV_Bz.js";import"./Link-DPoQWp8b.js";import"./index-Dh_ZEezr.js";import"./lodash-C9IH0Co_.js";import"./useApp-CbsNAgy-.js";import"./index-DeQzmwkl.js";import"./useAnalytics-DamcfwoQ.js";import"./Page-ifEnnNRu.js";import"./useMediaQuery-CMXQOu7V.js";import"./Tooltip-CBaTw1W3.js";import"./Popper-BmTpqIY7.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
  type: string;
  title: string;
  subtitle: string;
}) => {
  const {
    type
  } = args;
  return <Page themeId={type}>
      <Header {...args}>{labels}</Header>
    </Page>;
}`,...t.parameters?.docs?.source}}};const z=["Default"];export{t as Default,z as __namedExportsOrder,k as default};
