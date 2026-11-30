import{j as e}from"./iframe-DEE2ntX9.js";import{H as o}from"./Header-B7L1WRpZ.js";import{P as p}from"./Page-DqTAojdn.js";import{H as r}from"./HeaderLabel-BMIUMqBp.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CORE7oEW.js";import"./Box-oy3uXA8J.js";import"./styled-DxyUEIWH.js";import"./Grid-DzYeqkKw.js";import"./makeStyles-CdyX-W-o.js";import"./Breadcrumbs-Bm6gixZg.js";import"./index-B9sM2jn7.js";import"./Popover-_9MvPKdi.js";import"./Modal-DWranzwx.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-C1AFBNhy.js";import"./List-BAO2IlFS.js";import"./ListContext-ppFDCuFR.js";import"./ListItem-Bkq2ewJL.js";import"./Link-DZoXW6bk.js";import"./index-DgUwyWk_.js";import"./lodash-D-NQFeE8.js";import"./useApp-DgTx3qTy.js";import"./index-BR6knnln.js";import"./useAnalytics-DG-d0FU2.js";import"./Page-CIv7BQnT.js";import"./useMediaQuery-BLRxn2vY.js";import"./Tooltip-CehoHMw5.js";import"./Popper-CZ94aBsx.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
