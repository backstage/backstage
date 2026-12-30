import{j as e,Z as n}from"./iframe-C4wVI7WI.js";import{H as a,r as i}from"./plugin-COwQ0ezC.js";import{S as o}from"./Grid-B1iFVq5z.js";import{w as c}from"./appWrappers-BIzs4qri.js";import{m}from"./makeStyles-iMECJnm3.js";import{s as p}from"./api-DS4dQLWm.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DreiFIuf.js";import"./Plugin-BsM1PRIT.js";import"./componentData-CcMd-8t3.js";import"./useAnalytics-B03YpC9o.js";import"./useApp-Cj29DGJo.js";import"./index-B1HG6wYE.js";import"./useRouteRef-CjJZaHrk.js";import"./WebStorage-kDOpgwYf.js";import"./useAsync-By6Dd0Eu.js";import"./useMountedState-BUMTQDvD.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DtX0Hyh2.js";import"./useIsomorphicLayoutEffect-Dn8OMkAV.js";import"./openLink-DZkKvTMJ.js";import"./BUIProvider-DY-wFgik.js";const E={title:"Plugins/Home/Components/SearchBar",decorators:[r=>c(e.jsx(e.Fragment,{children:e.jsx(n,{apis:[[p,{query:()=>Promise.resolve({results:[]})}]],children:e.jsx(r,{})})}),{mountedRoutes:{"/hello-search":i}})],tags:["!manifest"]},t=()=>e.jsx(o,{container:!0,justifyContent:"center",spacing:6,children:e.jsx(o,{container:!0,item:!0,xs:12,alignItems:"center",direction:"row",children:e.jsx(a,{placeholder:"Search"})})}),d=m(r=>({searchBar:{display:"flex",maxWidth:"60vw",backgroundColor:r.palette.background.paper,boxShadow:r.shadows[1],padding:"8px 0",borderRadius:"50px",margin:"auto"},searchBarOutline:{borderStyle:"none"}})),s=()=>{const r=d();return e.jsx(o,{container:!0,justifyContent:"center",spacing:6,children:e.jsx(o,{container:!0,item:!0,xs:12,alignItems:"center",direction:"row",children:e.jsx(a,{classes:{root:r.searchBar},InputProps:{classes:{notchedOutline:r.searchBarOutline}},placeholder:"Search"})})})};t.__docgenInfo={description:"",methods:[],displayName:"Default"};s.__docgenInfo={description:"",methods:[],displayName:"CustomStyles"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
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
