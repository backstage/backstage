import{j as e,Y as n}from"./iframe-BtvOo3VJ.js";import{H as a,r as i}from"./plugin-rmM41hZe.js";import{S as o}from"./Grid-bbspS7Yu.js";import{w as c}from"./appWrappers-CflYi_dm.js";import{m}from"./makeStyles-DjdqxF1h.js";import{s as p}from"./api-U5kvUz3j.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DcdkcEUP.js";import"./Plugin-CTd4hgGl.js";import"./componentData-BJyiWzGY.js";import"./useAnalytics-CweZcKfC.js";import"./useApp-BlgU15Pb.js";import"./index-CRhF2GZ1.js";import"./useRouteRef-Dk9zvVxB.js";import"./WebStorage-DvF1ziog.js";import"./useAsync-DsG1JTfH.js";import"./useMountedState-CuBZjg5F.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DtVtmIpa.js";import"./useIsomorphicLayoutEffect-DBeyQSI7.js";import"./openLink-B4sF6Lbl.js";import"./BUIProvider-B_7dgsEJ.js";const E={title:"Plugins/Home/Components/SearchBar",decorators:[r=>c(e.jsx(e.Fragment,{children:e.jsx(n,{apis:[[p,{query:()=>Promise.resolve({results:[]})}]],children:e.jsx(r,{})})}),{mountedRoutes:{"/hello-search":i}})],tags:["!manifest"]},t=()=>e.jsx(o,{container:!0,justifyContent:"center",spacing:6,children:e.jsx(o,{container:!0,item:!0,xs:12,alignItems:"center",direction:"row",children:e.jsx(a,{placeholder:"Search"})})}),d=m(r=>({searchBar:{display:"flex",maxWidth:"60vw",backgroundColor:r.palette.background.paper,boxShadow:r.shadows[1],padding:"8px 0",borderRadius:"50px",margin:"auto"},searchBarOutline:{borderStyle:"none"}})),s=()=>{const r=d();return e.jsx(o,{container:!0,justifyContent:"center",spacing:6,children:e.jsx(o,{container:!0,item:!0,xs:12,alignItems:"center",direction:"row",children:e.jsx(a,{classes:{root:r.searchBar},InputProps:{classes:{notchedOutline:r.searchBarOutline}},placeholder:"Search"})})})};t.__docgenInfo={description:"",methods:[],displayName:"Default"};s.__docgenInfo={description:"",methods:[],displayName:"CustomStyles"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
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
