import{j as e}from"./iframe-CzZVRZU0.js";import{H as o}from"./Header-Bb3WI_VZ.js";import{P as p}from"./Page-BZFIgyD1.js";import{H as r}from"./HeaderLabel-D9roGGMA.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CVdWSa3c.js";import"./Box-CVnXsMDC.js";import"./styled-DRE1PaC8.js";import"./Grid-BqTtxVi1.js";import"./makeStyles-Bc5iCsiz.js";import"./Breadcrumbs-kiNKe-Ao.js";import"./index-B9sM2jn7.js";import"./Popover-Xnlx4GIa.js";import"./Modal-yUirAUmb.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-B1LG95Rb.js";import"./List-DL7a-7xc.js";import"./ListContext-DkwedvKu.js";import"./ListItem-CRHgtt6w.js";import"./Link-BiJNgK-v.js";import"./index-Du2s5goI.js";import"./lodash-Ft_0oI1_.js";import"./useApp-nSd7fgbE.js";import"./index-pZYksnOW.js";import"./useAnalytics-DgBZVcH9.js";import"./Page-CyJHLAWq.js";import"./useMediaQuery-Chi18fUk.js";import"./Tooltip-ftwiKMRI.js";import"./Popper-IZDuABON.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
