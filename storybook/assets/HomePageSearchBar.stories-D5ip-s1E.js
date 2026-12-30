import{j as e,Z as n}from"./iframe-BlsQALJt.js";import{H as a,r as i}from"./plugin-CZDrQmE7.js";import{S as o}from"./Grid-8KbsEndC.js";import{w as c}from"./appWrappers-kedI49bn.js";import{m}from"./makeStyles-DPymSw3k.js";import{s as p}from"./api-DX7IOmJ-.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DhnCM_z1.js";import"./Plugin-C7x3KHw-.js";import"./componentData-yQ8SfMsE.js";import"./useAnalytics-DhmHcXjZ.js";import"./useApp-a73NJJpN.js";import"./index-BgevpaSF.js";import"./useRouteRef-BRNFY-VM.js";import"./WebStorage-b6JNYrB0.js";import"./useAsync-BW18p3m2.js";import"./useMountedState-C45qrOPf.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-CLFPiHS8.js";import"./useIsomorphicLayoutEffect-ao1X5f_1.js";import"./openLink-DVq0sGc2.js";import"./BUIProvider-USUFaPIa.js";const E={title:"Plugins/Home/Components/SearchBar",decorators:[r=>c(e.jsx(e.Fragment,{children:e.jsx(n,{apis:[[p,{query:()=>Promise.resolve({results:[]})}]],children:e.jsx(r,{})})}),{mountedRoutes:{"/hello-search":i}})],tags:["!manifest"]},t=()=>e.jsx(o,{container:!0,justifyContent:"center",spacing:6,children:e.jsx(o,{container:!0,item:!0,xs:12,alignItems:"center",direction:"row",children:e.jsx(a,{placeholder:"Search"})})}),d=m(r=>({searchBar:{display:"flex",maxWidth:"60vw",backgroundColor:r.palette.background.paper,boxShadow:r.shadows[1],padding:"8px 0",borderRadius:"50px",margin:"auto"},searchBarOutline:{borderStyle:"none"}})),s=()=>{const r=d();return e.jsx(o,{container:!0,justifyContent:"center",spacing:6,children:e.jsx(o,{container:!0,item:!0,xs:12,alignItems:"center",direction:"row",children:e.jsx(a,{classes:{root:r.searchBar},InputProps:{classes:{notchedOutline:r.searchBarOutline}},placeholder:"Search"})})})};t.__docgenInfo={description:"",methods:[],displayName:"Default"};s.__docgenInfo={description:"",methods:[],displayName:"CustomStyles"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Grid container justifyContent="center" spacing={6}>
      <Grid container item xs={12} alignItems="center" direction="row">
        <HomePageSearchBar placeholder="Search" />
      </Grid>
    </Grid>;
}`,...t.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  const classes = useStyles();
  return <Grid container justifyContent="center" spacing={6}>
      <Grid container item xs={12} alignItems="center" direction="row">
        <HomePageSearchBar classes={{
        root: classes.searchBar
      }} InputProps={{
        classes: {
          notchedOutline: classes.searchBarOutline
        }
      }} placeholder="Search" />
      </Grid>
    </Grid>;
}`,...s.parameters?.docs?.source}}};const N=["Default","CustomStyles"];export{s as CustomStyles,t as Default,N as __namedExportsOrder,E as default};
