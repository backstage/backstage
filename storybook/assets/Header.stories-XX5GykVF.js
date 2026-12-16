import{j as e}from"./iframe-b-099oUY.js";import{H as o}from"./Header-CaEsEDCr.js";import{P as p}from"./Page-DwmiPznt.js";import{H as r}from"./HeaderLabel-DdHajPR7.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-OAbfSc4-.js";import"./Box-D9XveD31.js";import"./styled-DFOIeRYe.js";import"./Grid-OGU4AuxV.js";import"./makeStyles-nA4O9eDo.js";import"./Breadcrumbs-D_l4VI4Z.js";import"./index-B9sM2jn7.js";import"./Popover-CQq0BwMj.js";import"./Modal-DFDAUd3n.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-Cjx3QuZD.js";import"./List-EeozQLm1.js";import"./ListContext-DexBsrCf.js";import"./ListItem-DuE5etL6.js";import"./Link-M6rUis4h.js";import"./index-C3PzfHZq.js";import"./lodash-BeFDzT7c.js";import"./useApp-CTv_aIDl.js";import"./index-BXF8Aip-.js";import"./useAnalytics-BGNytMQe.js";import"./Page-K-WVuRJa.js";import"./useMediaQuery-xrU8P8pr.js";import"./Tooltip-BK1-ERF8.js";import"./Popper-ySjTxCrZ.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
