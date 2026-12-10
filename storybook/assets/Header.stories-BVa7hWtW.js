import{j as e}from"./iframe-DTfmXPpm.js";import{H as o}from"./Header-DJMISUVt.js";import{P as p}from"./Page-CnRNR30y.js";import{H as r}from"./HeaderLabel-95QH3o2q.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CftDtmhp.js";import"./Box-DMmENevo.js";import"./styled-Bhj8tEPj.js";import"./Grid-D-QvY8qv.js";import"./makeStyles-ClrtBeWW.js";import"./Breadcrumbs-B549xhje.js";import"./index-B9sM2jn7.js";import"./Popover-BIJBs9_G.js";import"./Modal-BLhfaGQf.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-Dv7KKhLw.js";import"./List-BEtE5Qbz.js";import"./ListContext-CdqXco6W.js";import"./ListItem-2FKgHT5h.js";import"./Link-DmZQSPZ1.js";import"./index-Epv78v90.js";import"./lodash-BmYBWLz6.js";import"./useApp-BWK1BRpO.js";import"./index-CYLBq16X.js";import"./useAnalytics-BCgTPWba.js";import"./Page-CtW3SqFn.js";import"./useMediaQuery-CHImBudl.js";import"./Tooltip-DIOvGx96.js";import"./Popper-BYRu3_-y.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
